import assert from 'node:assert/strict';
import test from 'node:test';
import {existsSync} from 'node:fs';
import {validateParams} from '../../public/assets/js/customize/schema.js';
import {loadEngine} from '../../customizer/framework/engine.js';
import {trackLiveObjects} from '../support/manifold-live.mjs';
import {getGenerator} from '../../public/assets/js/customize/registry.js';
import {loadBuilder} from '../../customizer/generators/index.js';
import definition from '../../public/assets/js/customize/generators/christmas-tree.js';
import {treeDimensions,treePartsLayout} from '../../public/assets/js/customize/christmas-tree.js';
import build from '../../customizer/generators/christmas-tree/build.js';
const wasm=await loadEngine();
const clean=r=>r.solids.forEach(({solid})=>solid.delete());

test('Christmas tree is discoverable and loaded by the worker',()=>{
  assert.equal(getGenerator('christmas-tree')?.id,'christmas-tree');
  assert.equal(typeof loadBuilder['christmas-tree'],'function');
  assert.ok(existsSync(new URL('../../public/assets/js/customize/generators/christmas-tree.js',import.meta.url)));
});

test('valid size endpoints export every part within the layout and assemble to the requested height',()=>{
  for(const style of ['layered','spiral','ribbed'])for(const size of [{height_mm:70,diameter_mm:45},{height_mm:180,diameter_mm:100}]) {
    const checked=validateParams(definition,{style,...size,tiers:size.diameter_mm===100?3:5,twist_degrees:30,topper:'none'});
    assert.ok(checked.ok,JSON.stringify(checked.fieldErrors));
    const layout=treePartsLayout(checked.value),printed=build(checked.value,{wasm}),assembly=build(checked.value,{wasm,presentation:true});
    try {
      assert.deepEqual(printed.solids.map(s=>s.name),layout.parts.map(p=>p.name));
      for(const {name,solid} of printed.solids){
        const b=solid.boundingBox();assert.ok(b.min[0]>=-1e-4&&b.min[1]>=-1e-4,name);
        assert.ok(b.max[0]<=layout.bounds[0]+1e-4&&b.max[1]<=layout.bounds[1]+1e-4,name);
        assert.ok(b.min[2]>=-1e-4,name);
      }
      const top=Math.max(...assembly.solids.map(({solid})=>solid.boundingBox().max[2]));
      assert.ok(Math.abs(top-size.height_mm)<1e-4);
    }finally{clean(printed);clean(assembly);}
  }
});

test('tree dimensions include topper and reject impossible LED envelopes and short tiers',()=>{
  const d=treeDimensions(validateParams(definition,{}).value);
  assert.equal(d.height,120);assert.equal(d.radius,35);assert.equal(d.bodyHeight,108);
  assert.ok(validateParams(definition,{style:'ribbed',lighting:'led'}).ok);
  assert.ok(validateParams(definition,{style:'ribbed',lighting:'led',diameter_mm:45,light_diameter_mm:45}).fieldErrors.light_diameter_mm);
  assert.ok(validateParams(definition,{style:'ribbed',lighting:'led',height_mm:70,light_height_mm:35,light_diameter_mm:45}).fieldErrors.light_height_mm);
  assert.ok(validateParams(definition,{height_mm:70,tiers:8}).fieldErrors.tiers);
});

test('assembled tree parts are connected individually and do not overlap',()=>{
  const volumes=[];
  for(const style of ['layered','spiral','ribbed']) {
    const checked=validateParams(definition,{style});assert.ok(checked.ok);
    const result=build(checked.value,{wasm,presentation:true});
    try {
      let volume=0;
      for(const {solid,name} of result.solids) {
        assert.equal(solid.status(),'NoError');assert.ok(solid.volume()>0);
        const components=solid.decompose();try{assert.equal(components.length,1,name);}finally{components.forEach(s=>s.delete());}
        volume+=solid.volume();
      }
      assert.ok(Math.abs(Math.max(...result.solids.map(s=>s.solid.boundingBox().max[2]))-120)<1e-4);
      for(let i=0;i<result.solids.length;i++)for(let j=i+1;j<result.solids.length;j++){
        const overlap=result.solids[i].solid.intersect(result.solids[j].solid);
        try{assert.ok(Math.abs(overlap.volume())<1e-4,`${style}: ${result.solids[i].name} / ${result.solids[j].name}: ${overlap.volume()}`);}finally{overlap.delete();}
      }
      volumes.push(volume);
    }finally{clean(result);}
  }
  assert.equal(new Set(volumes.map(Math.round)).size,3);
});

test('LED tree preserves the selected cylindrical light envelope and releases temporary solids',()=>{
  const guard=trackLiveObjects(wasm);
  try {
    for(const diameter_mm of [45,50,70]) {
      const checked=validateParams(definition,{style:'ribbed',lighting:'led',diameter_mm,light_diameter_mm:30});assert.ok(checked.ok);
      const result=build(checked.value,{wasm:guard.ctxWasm,presentation:true});
      assert.equal(guard.live.size,result.solids.length);
      const raw=wasm.Manifold.cylinder(19.99,15,15,48),envelope=raw.translate([0,0,0.001]);
      try{for(const {solid}of result.solids){const overlap=solid.intersect(envelope);try{assert.ok(Math.abs(overlap.volume())<1e-4);}finally{overlap.delete();}}}finally{raw.delete();envelope.delete();}
      clean(result);assert.equal(guard.live.size,0);
    }
  }finally{guard.restore();}
});
