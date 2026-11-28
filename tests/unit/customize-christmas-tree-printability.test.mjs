import assert from 'node:assert/strict';
import test from 'node:test';
import {loadEngine} from '../../customizer/framework/engine.js';
import {validateParams} from '../../public/assets/js/customize/schema.js';
import definition from '../../public/assets/js/customize/generators/christmas-tree.js';
import build from '../../customizer/generators/christmas-tree/build.js';
import * as dimensions from '../../public/assets/js/customize/christmas-tree.js';

const wasm=await loadEngine();
const clean=result=>result.solids.forEach(part=>part.solid.delete());

test('default layered tree exports every tier and separate star bed-backed',()=>{
  const checked=validateParams(definition,{});assert.ok(checked.ok);
  const result=build(checked.value,{wasm});
  try {
    assert.equal(result.solids.filter(part=>/^Tier \d+$/.test(part.name)).length,checked.value.tiers);
    assert.ok(result.solids.some(part=>part.name==='Star topper'));
    for(const {name,solid}of result.solids){const b=solid.boundingBox();assert.ok(Math.abs(b.min[2])<1e-5,`${name} must start on the bed`);}
  } finally {clean(result);}
});

test('tree exposes a same-clearance connection fit sample and preserves all sample parts',()=>{
  assert.ok(definition.schema.model_kind,'tree needs a separate connection sample');
  const checked=validateParams(definition,{model_kind:'fit',joint_clearance_mm:.4});assert.ok(checked.ok);
  const result=build(checked.value,{wasm});
  try {assert.ok(result.solids.some(part=>/peg/i.test(part.name)));assert.ok(result.solids.some(part=>/socket/i.test(part.name)));}
  finally {clean(result);}
});

test('tree rejects layered LED and slopes beyond a support-free twist',()=>{
  const light=validateParams(definition,{style:'layered',lighting:'led'});
  assert.ok(light.fieldErrors.lighting,'layered LED must explain its incompatible joints');
  assert.ok(validateParams(definition,{style:'ribbed',lighting:'led'}).ok,'continuous LED tree remains available');
  const twist=validateParams(definition,{style:'spiral',height_mm:70,diameter_mm:100,twist_degrees:180});
  assert.ok(twist.fieldErrors.twist_degrees,'steep twisted flutes must be constrained');
});

test('assembled tree is rigidly transformed from every printed part',()=>{
  assert.equal(typeof dimensions.treePartsLayout,'function','shared print and assembly placements are required');
  const p=validateParams(definition,{}).value,layout=dimensions.treePartsLayout(p);
  const printed=build(p,{wasm}),assembled=build(p,{wasm,presentation:true});
  try {
    for(const part of layout.parts){
      const a=printed.solids.find(s=>s.name===part.name).solid,b=assembled.solids.find(s=>s.name===part.name).solid;
      const centered=a.translate(part.print.map(v=>-v)),local=centered.rotate(part.printRotation.map(v=>-v));
      const rotated=local.rotate(part.rotation),placed=rotated.translate(part.assembly);
      const missing=b.subtract(placed),extra=placed.subtract(b);
      try{assert.ok(Math.abs(missing.volume())+Math.abs(extra.volume())<1e-4,part.name);}
      finally{[centered,local,rotated,placed,missing,extra].forEach(x=>x.delete());}
    }
  } finally {[printed,assembled].forEach(clean);}
});


test('fit coupon uses the same peg and socket as the tree at both clearance limits',()=>{
  for(const gap of [.15,.5]) {
    const treeParams=validateParams(definition,{joint_clearance_mm:gap}).value;
    const sampleParams=validateParams(definition,{model_kind:'fit',joint_clearance_mm:gap,lighting:'led'});
    assert.ok(sampleParams.ok,'sample must ignore unrelated LED compatibility');
    const tree=build(treeParams,{wasm,presentation:true}),sample=build(sampleParams.value,{wasm});
    const layout=dimensions.treePartsLayout(sampleParams.value),temps=[];
    const track=o=>{temps.push(o);return o;};
    const byName=(r,n)=>r.solids.find(s=>s.name===n).solid;
    const local=n=>track(byName(sample,n).translate(layout.parts.find(p=>p.name===n).print.map(x=>-x)));
    try {
      const base=byName(tree,'Base'),tier=byName(tree,'Tier 1');
      const samplePeg=track(local('Peg fit sample').translate([0,0,2]));
      const pegRegion=track(wasm.Manifold.cube([8,8,2.9],true).translate([0,0,6.5]));
      const treePeg=track(base.intersect(pegRegion)),couponPeg=track(samplePeg.intersect(pegRegion));
      const pegA=track(treePeg.subtract(couponPeg)),pegB=track(couponPeg.subtract(treePeg));
      assert.ok(pegA.volume()+pegB.volume()<1e-4,`peg differs at ${gap}`);
      const receiver=track(local('Socket fit sample').translate([0,0,5]));
      const socketRegion=track(wasm.Manifold.cube([7,7,3.1],true).translate([0,0,6.6]));
      const treeSocket=track(tier.intersect(socketRegion)),couponSocket=track(receiver.intersect(socketRegion));
      const socketA=track(treeSocket.subtract(couponSocket)),socketB=track(couponSocket.subtract(treeSocket));
      assert.ok(socketA.volume()+socketB.volume()<1e-4,`socket differs at ${gap}`);
      const height=dimensions.treeDimensions(treeParams).bodyHeight;
      const top=byName(tree,`Tier ${treeParams.tiers}`);
      const starReceiver=track(local('Socket fit sample').translate([0,0,height-8]));
      const slotRegion=track(wasm.Manifold.cube([4,4,2.3],true).translate([0,0,height-1.25]));
      const treeSlot=track(top.intersect(slotRegion)),couponSlot=track(starReceiver.intersect(slotRegion));
      const starA=track(treeSlot.subtract(couponSlot)),starB=track(couponSlot.subtract(treeSlot));
      assert.ok(starA.volume()+starB.volume()<1e-4,`star slot differs at ${gap}`);
      const star=byName(tree,'Star topper');
      assert.ok(star.boundingBox().min[2]<=height-2,'star tab should engage at least 2 mm');
      for(let i=0;i<tree.solids.length;i++)for(let j=i+1;j<tree.solids.length;j++){
        const overlap=track(tree.solids[i].solid.intersect(tree.solids[j].solid));
        assert.ok(Math.abs(overlap.volume())<1e-4,`${tree.solids[i].name} / ${tree.solids[j].name} at ${gap}`);
      }
      assert.equal(sample.solids.length,3);
      assert.ok(!sample.warnings.some(w=>w.includes('LED light is not included')));
    } finally {temps.reverse().forEach(o=>o.delete());clean(tree);clean(sample);}
  }
});

test('smallest accepted top tier retains material beneath the star slot and around it',()=>{
  const checked=validateParams(definition,{height_mm:70,diameter_mm:45,tiers:7});
  assert.ok(checked.ok,JSON.stringify(checked.fieldErrors));
  const p=checked.value,d=dimensions.treeDimensions(p),result=build(p,{wasm,presentation:true});
  const top=result.solids.find(s=>s.name===`Tier ${p.tiers}`).solid,temps=[];
  const track=o=>{temps.push(o);return o;};
  try {
    // At this height both the upward socket and downward star slot are closed.
    const z=d.bodyHeight-2.55;
    const probe=track(wasm.Manifold.cube([2,2,.1],true).translate([0,0,z]));
    const material=track(top.intersect(probe));
    assert.ok(material.volume()>0.39,'joint roof and star slot must have a substantial solid floor');
    // The four cardinal directions retain a wall at the height of the star slot.
    for(const [x,y] of [[3,0],[-3,0],[0,3],[0,-3]]) {
      const wall=track(wasm.Manifold.cube([.4,.4,.1],true).translate([x,y,d.bodyHeight-1]));
      const intersection=track(top.intersect(wall));
      assert.ok(intersection.volume()>.015,`missing wall at ${x},${y}`);
    }
  }finally{temps.reverse().forEach(o=>o.delete());clean(result);}
});


test('successive layers have support at representative printable settings',()=>{
  for(const settings of [{style:'layered'},{style:'layered',height_mm:70,diameter_mm:45,tiers:7},{style:'layered',height_mm:180,diameter_mm:100,tiers:3},{style:'spiral'}, {style:'ribbed'},{style:'ribbed',lighting:'led'}]) {
    const checked=validateParams(definition,settings);assert.ok(checked.ok);
    const result=build(checked.value,{wasm}),temps=[];
    const track=o=>{temps.push(o);return o;};
    try {
      const parts=settings.style==='layered'?result.solids.filter(p=>p.name!=='Star topper'):[{name:'continuous tree',solid:track(wasm.Manifold.union(result.solids.filter(p=>p.name!=='Star topper').map(p=>p.solid)))}];
      for(const {name,solid} of parts) {
        const height=solid.boundingBox().max[2];
        for(let z=.45;z<height;z+=.4) {
          // Socket ceilings close a short, deliberately bridgeable gap.
          if(settings.style==='layered'&&/^Tier/.test(name)&&z>=3.15&&z<=3.7)continue;
          // The cable notch has a 4 mm flat bridge at its ceiling.
          if(settings.lighting==='led'&&z>=2&&z<=2.4)continue;
          const below=solid.slice(z-.4),above=solid.slice(z),support=below.offset(.42,'Round',2,48),extra=above.subtract(support);
          try {assert.ok(extra.area()<.03,`${settings.style} ${name} z=${z.toFixed(2)} unsupported area ${extra.area()}`);}
          finally{[below,above,support,extra].forEach(s=>s.delete());}
        }
      }
    }finally{temps.reverse().forEach(o=>o.delete());clean(result);}
  }
});
