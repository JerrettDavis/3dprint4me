import assert from 'node:assert/strict';
import test from 'node:test';
import {loadEngine} from '../../customizer/framework/engine.js';
import {validateParams} from '../../public/assets/js/customize/schema.js';
import flexi from '../../public/assets/js/customize/generators/holiday-flexi.js';
import spinner from '../../public/assets/js/customize/generators/holiday-spinner.js';
import {flexiLayout} from '../../public/assets/js/customize/holiday-flexi.js';
import {spinnerMechanics} from '../../public/assets/js/customize/holiday-spinner.js';
import buildFlexi from '../../customizer/generators/holiday-flexi/build.js';
import buildSpinner from '../../customizer/generators/holiday-spinner/build.js';

const wasm=await loadEngine();
const clean=model=>model.solids.forEach(part=>part.solid.delete());
const configured=(g,p)=>{const result=validateParams(g,p);assert.ok(result.ok,result.errors.join('; '));return result.value;};

test('snowman crown extends distinctly above the white head rather than being buried in it',()=>{
  const p=configured(flexi,{character:'snowman'}),model=buildFlexi(p,{wasm});
  const body=model.solids.find(part=>part.name===`Segment ${p.body_segments} body`).solid;
  const raw=wasm.Manifold.cube([p.length_mm*.06,60,30],true),region=raw.translate([p.length_mm*.97,0,15]);
  const white=body.intersect(region);
  try {assert.ok(Math.abs(white.volume())<1e-4,'the upper crown must be black all the way to its supported back, with no white head swallowing it');}
  finally {[raw,region,white].forEach(o=>o.delete());clean(model);}
});

test('gingerbread keeps red buttons on its torso rather than its pelvis',()=>{
  const p=configured(flexi,{character:'gingerbread'}),model=buildFlexi(p,{wasm});
  try {
    assert.equal(model.solids.some(part=>part.name==='Segment 1 details'),false,'the first pelvis/feet section must not carry the crotch dot');
    assert.ok(model.solids.some(part=>/^Segment [2-5] details$/.test(part.name)),'a cookie still needs a visible torso button');
  } finally {clean(model);}
});

test('gingerbread has two feet with a raised central pelvis instead of a third low lobe',()=>{
  const p=configured(flexi,{character:'gingerbread',attachment:'none'}),model=buildFlexi(p,{wasm});
  const raw=wasm.Manifold.cube([2,2,8],true),probe=raw.translate([p.length_mm*.025,0,4]);
  const lower=wasm.Manifold.union(model.solids.filter(part=>part.name.startsWith('Segment 1 ')).map(part=>part.solid)),middle=lower.intersect(probe);
  try {assert.ok(Math.abs(middle.volume())<1e-4,'the center between the feet must be a notch, not a third cookie toe');}
  finally {[raw,probe,lower,middle].forEach(o=>o.delete());clean(model);}
});

test('snowman lower snowball has a round front silhouette above the captured mechanism',()=>{
  const p=configured(flexi,{character:'snowman'}),model=buildFlexi(p,{wasm});
  const snow=wasm.Manifold.union(model.solids.filter(part=>part.name.startsWith('Segment 1 ')).map(part=>part.solid));
  const section=snow.slice(7),bounds=section.bounds(),aspect=(bounds.max[0]-bounds.min[0])/(bounds.max[1]-bounds.min[1]);
  try {assert.ok(aspect>=.9&&aspect<=1.1,`round lower snowball expected; measured aspect ${aspect}`);}
  finally {section.delete();snow.delete();clean(model);}
});

test('graduated snowman cores preserve their complete span, full-size joints and minimum section',()=>{
  for(const body_segments of [2,3,4,5])for(const length_mm of [80,100,120,140])for(const clearance_mm of [.25,.5])for(const attachment of ['none','loop']) {
    const checked=validateParams(flexi,{character:'snowman',body_segments,length_mm,clearance_mm,attachment});
    if(!checked.ok)continue;
    const p=checked.value,l=flexiLayout(p),start=attachment==='loop'?7:0;
    assert.ok(Math.abs(l.segments.at(-1).end-length_mm*.8)<1e-8,'redistribution cannot change the original complete body span');
    assert.equal(l.segments[0].start,start);
    for(const segment of l.segments)assert.ok(segment.end-segment.start>=6.5-1e-8,'every real core retains the minimum supported width');
    const gap=l.segments[1].start-l.segments[0].end;
    for(let i=0;i<l.joints.length;i++) {
      assert.ok(Math.abs(l.segments[i+1].start-l.segments[i].end-gap)<1e-8,'captured joint spacing stays unscaled');
      assert.equal(l.joints[i].a[0],l.segments[i].end+.8+l.radius);
    }
  }
  const p=configured(flexi,{character:'snowman'}),l=flexiLayout(p);
  assert.ok(l.segments[0].end-l.segments[0].start>l.segments.at(-1).end-l.segments.at(-1).start,'lower snowball needs more longitudinal room');
  const a=flexiLayout(configured(flexi,{character:'snowman',model_kind:'fit'}));
  const b=flexiLayout(configured(flexi,{character:'reindeer',model_kind:'fit'}));
  assert.deepEqual(a,b,'the shared two-link fit sample must not inherit the snowball redistribution');
});

test('reindeer has substantial cream torso patches and dark capped hoof tips',()=>{
  const p=configured(flexi,{}),model=buildFlexi(p,{wasm}),layout=flexiLayout(p),L=p.length_mm;
  try {
    const belly=model.solids.find(part=>part.name==='Segment 2 details icing');
    assert.ok(belly&&belly.solid.volume()>10,'cream belly relief must interrupt the plain barrel torso');
    const bounds=belly.solid.boundingBox();
    assert.ok((bounds.max[0]-bounds.min[0])>(bounds.max[1]-bounds.min[1])*1.2,'the belly must be elongated, not another round button');
    assert.equal(model.solids.some(part=>part.name==='Segment 1 details icing'),false,'the rump must not carry a third cream button');
    const seam=layout.joints[0].a[0]+layout.centerRadius/2+p.clearance_mm/2;
    assert.ok(bounds.min[0]>=seam+5*L/100,'the cream belly must end cleanly inside its shell, before the joint seam');
    const seg=layout.segments[0],cx=(seg.start+seg.end)/2,legX=cx-Math.min(1.5*L/100,layout.coreWidth*.1);
    const raw=wasm.Manifold.cube([2,1,3],true),toe=raw.translate([legX,L*.244,1.5]);
    const hoof=model.solids.find(part=>part.name==='Segment 1 face').solid.intersect(toe);
    try {assert.ok(hoof.volume()>.1,'a dark outer hoof cap must reach the edge instead of being a black oval inside a brown cup');}
    finally {[raw,toe,hoof].forEach(o=>o.delete());}
  } finally {clean(model);}
});

test('reindeer muzzle has a visible smile between its nose and scarf',()=>{
  const p=configured(flexi,{}),model=buildFlexi(p,{wasm}),L=p.length_mm;
  const face=model.solids.find(part=>part.name===`Segment ${p.body_segments} face`).solid;
  const raw=wasm.Manifold.cube([1.6,1.6,20],true),probe=raw.translate([L*.713,0,10]),mouth=face.intersect(probe);
  try {assert.ok(mouth.volume()>.3,'a clean dark smile must be visible below the red nose and above the scarf');}
  finally {[raw,probe,mouth].forEach(o=>o.delete());clean(model);}
});

test('reindeer smile is a narrow continuous U with a clear center drop',()=>{
  const p=configured(flexi,{}),model=buildFlexi(p,{wasm}),k=p.length_mm/100,temps=[],t=o=>{temps.push(o);return o;};
  const face=model.solids.find(part=>part.name===`Segment ${p.body_segments} face`).solid;
  try {
    const section=t(face.slice(1)),window=t(t(wasm.CrossSection.square([5*k,9*k],true)).translate([72*k,0]));
    const smile=t(section.intersect(window)),bounds=smile.bounds();
    assert.ok(bounds.max[1]-bounds.min[1]>=5.8*k&&bounds.max[1]-bounds.min[1]<=6.4*k,'smile should span about six mm, not a thick full-width moustache');
    const centers=[];
    for(const y of [0,2.5*k]) {
      const band=t(t(wasm.CrossSection.square([5*k,.03*k],true)).translate([72*k,y]));
      const stripe=t(smile.intersect(band)),b=stripe.bounds(),thickness=b.max[0]-b.min[0];
      assert.ok(thickness>=.7*k&&thickness<=1.25*k,`the smile stroke must stay narrow, measured ${thickness}`);
      centers.push((b.min[0]+b.max[0])/2);
    }
    assert.ok(centers[1]-centers[0]>=1.3*k,'the center needs a clearly visible U-shaped drop');
    const pieces=smile.decompose();temps.push(...pieces);
    assert.equal(pieces.length,1,'smile stroke must be continuous');
  }finally {temps.reverse().forEach(o=>o.delete());clean(model);}
});

test('snowflake has sixfold symmetry and real branch twigs inside the moving envelope',()=>{
  for(const ring_count of [1,2]) {
  const p=configured(spinner,{silhouette:'bauble',center:'snowflake',ring_count}),m=spinnerMechanics(p),model=buildSpinner(p,{wasm});
  const center=model.solids.at(-1).solid,temps=[],t=o=>{temps.push(o);return o;};
  try {
    const section=t(center.slice(.8)),clip=t(wasm.CrossSection.circle(m.centerRadius*.83,96)),inside=t(section.intersect(clip));
    const rotated=t(inside.rotate(60)),a=t(inside.subtract(rotated)),b=t(rotated.subtract(inside));
    assert.ok(a.area()+b.area()<.02,'an unmatched bearing axis must not turn sixfold snow into an eight-spoke wheel');
    const bars=[];
    for(let angle=0;angle<180;angle+=30)bars.push(t(t(wasm.CrossSection.square([m.centerRadius*2,3.6],true)).rotate(angle)));
    const corridors=t(wasm.CrossSection.union(bars)),twigs=t(inside.subtract(corridors));
    assert.ok(twigs.area()>m.centerRadius*.55,'snow needs paired branching details, not only straight spokes');
  } finally {temps.reverse().forEach(o=>o.delete());clean(model);}
  }
});

test('wrapped gift center has a raised horizontal cross ribbon rather than a hanging tag',()=>{
  for(const silhouette of ['star','bauble'])for(const ring_count of [1,2]) {
    const p=configured(spinner,{silhouette,center:'gift',ring_count}),r=spinnerMechanics(p).centerRadius,model=buildSpinner(p,{wasm});
    const center=model.solids.at(-1).solid,temps=[],t=o=>{temps.push(o);return o;};
    try {
      for(const side of [-1,1]) {
        const raw=t(wasm.Manifold.cube([r*.12,r*.08,.4],true)),probe=t(raw.translate([side*r*.4,-r*.15,8.25]));
        const ribbon=t(center.intersect(probe));
        assert.ok(ribbon.volume()>r*r*.001,'the parcel needs visible raised cross ribbon on both sides of the knot');
      }
    } finally {temps.reverse().forEach(o=>o.delete());clean(model);}
  }
});
