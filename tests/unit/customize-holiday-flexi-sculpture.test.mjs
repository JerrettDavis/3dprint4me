import assert from 'node:assert/strict';
import test from 'node:test';
import {loadEngine} from '../../customizer/framework/engine.js';
import {validateParams} from '../../public/assets/js/customize/schema.js';
import definition from '../../public/assets/js/customize/generators/holiday-flexi.js';
import build from '../../customizer/generators/holiday-flexi/build.js';
import {flexiLayout} from '../../public/assets/js/customize/holiday-flexi.js';
import {trackLiveObjects} from '../support/manifold-live.mjs';

test('long three-section gingerbread lower legs fuse into the cookie torso',async()=>{
  const wasm=await loadEngine(),checked=validateParams(definition,{character:'gingerbread',length_mm:140,body_segments:3,clearance_mm:.5});
  assert.ok(checked.ok);
  const result=build(checked.value,{wasm});
  const lower=wasm.Manifold.union(result.solids.filter(s=>s.name.startsWith('Segment 1 ')).map(s=>s.solid));
  const components=lower.decompose();
  try {assert.equal(components.filter(s=>Math.abs(s.volume())>1e-6).length,1,'both legs must have substantial material contact with the lower torso');}
  finally {[lower,...components,...result.solids.map(s=>s.solid)].forEach(s=>s.delete());}
});

for(const character of ['reindeer','snowman','gingerbread'])test(`${character}: valid boundary grid keeps every section connected and clear`,async t=>{
  const wasm=await loadEngine();let builds=0;
  for(const body_segments of [2,3,4,5])for(const attachment of ['none','loop'])for(const clearance_mm of [.25,.35,.5]) {
    const valid=[];
    for(let length_mm=80;length_mm<=140;length_mm+=5) {
      const checked=validateParams(definition,{character,body_segments,attachment,clearance_mm,length_mm});
      if(checked.ok)valid.push(checked.value);
    }
    const indices=new Set([0,Math.floor((valid.length-1)/2),valid.length-1]);
    for(const index of indices) {
      const p=valid[index];if(!p)continue;
      const label=JSON.stringify({character,body_segments,attachment,clearance_mm,length_mm:p.length_mm});
      const result=build(p,{wasm}),groups=[];
      try {
        for(let i=1;i<=body_segments;i++) {
          const group=wasm.Manifold.union(result.solids.filter(s=>s.name.startsWith(`Segment ${i} `)).map(s=>s.solid));groups.push(group);
          const components=group.decompose();
          try {
            // A negative component is an enclosed void, not a detached piece.
            // Float32 color-boundary reunions can leave microscopic cavities;
            // retain a separate strict volume budget rather than count them as limbs.
            assert.equal(components.filter(s=>s.volume()>1e-6).length,1,`${label}: disconnected section ${i}`);
            assert.ok(components.reduce((sum,s)=>sum+Math.max(0,-s.volume()),0)<=1e-4,`${label}: unexpected enclosed cavity in section ${i}`);
          }
          finally {components.forEach(s=>s.delete());}
        }
        for(let a=0;a<groups.length;a++)for(let b=a+1;b<groups.length;b++)
          assert.ok(groups[a].minGap(groups[b],clearance_mm)>=clearance_mm-1e-4,`${label}: sections ${a+1}/${b+1} lose selected gap`);
        builds++;
      } finally {[...groups,...result.solids.map(s=>s.solid)].forEach(s=>s.delete());}
    }
  }
  t.diagnostic(`${builds} complete models: every count, hanger and clearance endpoint/midpoint; minimum/middle/maximum valid lengths`);
});

test('snowman lower head is rounded snow mass rather than an exposed long narrow neck',async()=>{
  const wasm=await loadEngine(),p=validateParams(definition,{character:'snowman'}).value,l=flexiLayout(p),result=build(p,{wasm});
  const head=wasm.Manifold.union(result.solids.filter(s=>s.name.startsWith('Segment 3 ')).map(s=>s.solid));
  const x=l.joints.at(-1).a[0]+l.centerRadius/2+p.length_mm*.10;
  const crop=wasm.Manifold.cube([1,80,20]).translate([x,-40,2]),section=head.intersect(crop);
  try {const b=section.boundingBox();assert.ok(b.max[1]-b.min[1]>=p.length_mm*.20,'head needs full snow volume close to its last joint');}
  finally {[head,crop,section,...result.solids.map(s=>s.solid)].forEach(s=>s.delete());}
});

test('character heads have substantial curved sculpture rather than a planar extruded face',async()=>{
  const wasm=await loadEngine();
  for(const character of ['reindeer','snowman','gingerbread']) {
    const p=validateParams(definition,{character}).value,result=build(p,{wasm});
    try {
      const head=wasm.Manifold.union(result.solids.filter(s=>s.name.startsWith('Segment 3 ')).map(s=>s.solid));
      try {
        assert.ok(head.boundingBox().max[2]>8,`${character}: head needs dimensional muzzle/face relief`);
        const mesh=head.getMesh(),levels=new Set();
        for(let i=0;i<mesh.vertProperties.length;i+=mesh.numProp) {
          const [x,,z]=mesh.vertProperties.slice(i,i+3);
          if(x>p.length_mm*.76&&z>5)levels.add(Math.round(z*20));
        }
        assert.ok(levels.size>30,`${character}: curved face needs a continuous height profile`);
      } finally {head.delete();}
    } finally {result.solids.forEach(s=>s.solid.delete());}
  }
});

test('snowman has graduated snowballs and a sculpted scarf distinct from cookie and deer anatomy',async()=>{
  const wasm=await loadEngine(),p=validateParams(definition,{character:'snowman'}).value;
  const result=build(p,{wasm}),layout=flexiLayout(p);
  try {
    const widths=layout.segments.slice(0,2).map((seg,i)=>{
      const group=wasm.Manifold.union(result.solids.filter(s=>s.name.startsWith(`Segment ${i+1} `)).map(s=>s.solid));
      // Above the low branch arms: measure snow volume rather than hand span.
      const crop=wasm.Manifold.cube([layout.coreWidth*.8,80,20]).translate([seg.start+layout.coreWidth*.1,-40,4.5]);
      const section=group.intersect(crop);
      try {const b=section.boundingBox();return b.max[1]-b.min[1];}
      finally {group.delete();crop.delete();section.delete();}
    });
    assert.ok(widths[0]>widths[1]*1.1,'bottom snowball must be visibly fuller than the middle snowball');
    const accents=result.solids.filter(s=>/details/.test(s.name));
    assert.ok(accents.some(s=>s.solid.boundingBox().max[2]>7),'scarf must wrap the rounded surface with raised folds');
  } finally {result.solids.forEach(s=>s.solid.delete());}
});

test('reindeer torso keeps a full animal silhouette around its captured joints',async()=>{
  const wasm=await loadEngine(),p=validateParams(definition,{}).value,result=build(p,{wasm}),layout=flexiLayout(p);
  try {
    const x=layout.joints[0].a[0]+layout.centerRadius/2;
    const probe=wasm.Manifold.cube([2,2,2]).translate([x-3,7,1]);
    const torso=wasm.Manifold.union(result.solids.filter(s=>s.name.startsWith('Segment 1 ')).map(s=>s.solid));
    const overlap=torso.intersect(probe);
    try {assert.ok(overlap.volume()>3,'haunch/chest silhouette must fill the old exposed bead-chain waist');}
    finally {probe.delete();torso.delete();overlap.delete();}
  }finally {result.solids.forEach(s=>s.solid.delete());}
});

test('sculpted anatomy preserves bed contact, material separation and captured gaps at both size/count extremes',async()=>{
  const wasm=await loadEngine(),guard=trackLiveObjects(wasm);
  try {
    for(const character of ['reindeer','snowman','gingerbread'])for(const limits of [
      {length_mm:80,body_segments:2,clearance_mm:.25},
      {length_mm:140,body_segments:5,clearance_mm:.5,attachment:'loop'}
    ]) {
      const checked=validateParams(definition,{character,...limits});assert.ok(checked.ok);
      const p=checked.value,result=build(p,{wasm:guard.ctxWasm});
      assert.equal(guard.live.size,result.solids.length,'build retains only exported solids');
      const groups=[];
      try {
        assert.ok(new Set(result.solids.map(s=>s.color)).size<=5);
        for(let i=1;i<=p.body_segments;i++) {
          const parts=result.solids.filter(s=>s.name.startsWith(`Segment ${i} `));
          const group=wasm.Manifold.union(parts.map(s=>s.solid));groups.push(group);
          assert.ok(Math.abs(group.boundingBox().min[2])<1e-5,'each segment starts flat on the bed');
          const components=group.decompose();
          try {
            assert.equal(components.filter(s=>s.volume()>1e-6).length,1,`${character} ${p.length_mm}: connected segment ${i}`);
            assert.ok(components.reduce((sum,s)=>sum+Math.max(0,-s.volume()),0)<=1e-4,'only microscopic negative numerical cavities are permitted');
          }
          finally {components.forEach(s=>s.delete());}
          for(let a=0;a<parts.length;a++)for(let b=a+1;b<parts.length;b++) {
            const intersection=parts[a].solid.intersect(parts[b].solid);
            // Conformal Float32 shells can differ by a few millionths of mm³.
            try {assert.ok(Math.abs(intersection.volume())<1e-4,`${character}: color volumes overlap`);}
            finally {intersection.delete();}
          }
        }
        const minX=Math.min(...groups.map(s=>s.boundingBox().min[0])),maxX=Math.max(...groups.map(s=>s.boundingBox().max[0]));
        assert.ok(Math.abs(maxX-minX-p.length_mm)<1e-4,'length includes all sculpted details');
        for(let a=0;a<groups.length;a++)for(let b=a+1;b<groups.length;b++)
          assert.ok(groups[a].minGap(groups[b],p.clearance_mm)>=p.clearance_mm-1e-4,`${character}: extremal joint gap`);
      } finally {[...groups,...result.solids.map(s=>s.solid)].forEach(s=>s.delete());}
      assert.equal(guard.live.size,0);
    }
  } finally {guard.restore();}
});

test('full reindeer shells permit a small independent bend instead of locking the captured loops',async()=>{
  const wasm=await loadEngine(),p=validateParams(definition,{}).value,result=build(p,{wasm}),layout=flexiLayout(p);
  const groups=[1,2].map(i=>wasm.Manifold.union(result.solids.filter(s=>s.name.startsWith(`Segment ${i} `)).map(s=>s.solid)));
  try {
    const pivot=layout.joints[0].a[0]+layout.centerRadius/2;
    for(const degrees of [-5,5]) {
      const shifted=groups[1].translate([-pivot,0,0]),rotated=shifted.rotate([0,0,degrees]),moved=rotated.translate([pivot,0,0]);
      const overlap=groups[0].intersect(moved);
      try {assert.ok(overlap.volume()<1e-4,'torso shell blocks a five-degree independent bend');}
      finally {[shifted,rotated,moved,overlap].forEach(s=>s.delete());}
    }
  } finally {[...groups,...result.solids.map(s=>s.solid)].forEach(s=>s.delete());}
});

test('face and icing have raised surfaces instead of sharing curved exterior top facets with the body',async()=>{
  const wasm=await loadEngine(),p=validateParams(definition,{}).value,result=build(p,{wasm});
  const upwardFacets=solid=>{
    const m=solid.getMesh(),facets=new Set();
    for(let i=0;i<m.triVerts.length;i+=3) {
      const pts=[0,1,2].map(j=>Array.from(m.vertProperties.slice(m.triVerts[i+j]*m.numProp,m.triVerts[i+j]*m.numProp+3)));
      const a=pts[1].map((v,j)=>v-pts[0][j]),b=pts[2].map((v,j)=>v-pts[0][j]);
      const n=[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],area=Math.hypot(...n);
      // Shared boundary edges at three-material junctions are valid. Detect
      // duplicate same-facing exterior facets, not merely their shared vertices.
      // Ignore vertical pocket walls, the bed and degenerate Boolean sheets.
      if(area>1e-7&&n[2]/area>.3&&pts.every(pt=>pt[2]>2))facets.add(pts.map(pt=>pt.map(v=>Math.round(v*10000)).join(',')).sort().join('|'));
    }
    return facets;
  };
  const assertSeparate=(a,b)=>assert.equal([...b].filter(facet=>a.has(facet)).length,0,'duplicate same-facing upward facets cause exterior tearing');
  try {
    // Positive control: the classifier must reject real duplicate upward faces.
    const raw=wasm.Manifold.cube([4,4,1],true),surface=raw.translate([0,0,4]),duplicate=surface.translate([0,0,0]);
    try {assert.throws(()=>assertSeparate(upwardFacets(surface),upwardFacets(duplicate)),/duplicate same-facing upward facets/);}
    finally {[raw,surface,duplicate].forEach(s=>s.delete());}
    const body=upwardFacets(result.solids.find(s=>s.name==='Segment 3 body').solid);
    for(const name of ['Segment 3 face','Segment 3 details icing']) {
      const region=upwardFacets(result.solids.find(s=>s.name===name).solid);
      assert.ok(region.size>20,'detail has a substantial curved exterior');
      assertSeparate(body,region);
    }
  } finally {result.solids.forEach(s=>s.solid.delete());}
});
