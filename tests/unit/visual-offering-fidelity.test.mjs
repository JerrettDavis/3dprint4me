import assert from 'node:assert/strict';
import test from 'node:test';
import {loadEngine} from '../../customizer/framework/engine.js';
import {loadBuilder} from '../../customizer/generators/index.js';
import {getGenerator} from '../../public/assets/js/customize/registry.js';
import {validateParams} from '../../public/assets/js/customize/schema.js';

test('a sign-only preview lies flat without implying an included stand',async()=>{
  const wasm=await loadEngine(),g=getGenerator('display-sign');
  const p=validateParams(g,{output:'sign'}).value,{default:build}=await loadBuilder[g.id]();
  const print=await build(p,{wasm}),display=await build(p,{wasm,presentation:true});
  try{
    assert.equal(display.solids.length,print.solids.length);
    for(let i=0;i<print.solids.length;i++){
      assert.deepEqual(display.solids[i].solid.boundingBox(),print.solids[i].solid.boundingBox());
      assert.ok(display.solids[i].solid.boundingBox().max[2]<=p.thickness_mm+.001);
      assert.equal(display.solids[i].solid.volume(),print.solids[i].solid.volume());
    }
  }finally{[...print.solids,...display.solids].forEach(part=>part.solid.delete());}
});

test('stocking cuffs and confectionery trim are actual disjoint model materials',async()=>{
  const wasm=await loadEngine();
  for(const [id,overrides] of [['holiday-gift-box',{shape:'stocking'}],['winter-scene-kit',{scene:'gingerbread-house',width_mm:100}]]){
    const g=getGenerator(id),p=validateParams(g,overrides).value,{default:build}=await loadBuilder[id]();
    const result=await build(p,{wasm});
    try{
      const details=result.solids.filter(part=>/stocking cuff| icing$| candy$/.test(part.name));
      assert.equal(details.length,id==='holiday-gift-box'?2:8);
      for(const detail of details){
        assert.equal(detail.solid.status(),'NoError');assert.ok(detail.solid.volume()>1);
        assert.ok(detail.color!==p.body_color||id==='winter-scene-kit');
        for(const other of result.solids.filter(part=>part!==detail)){
          const overlap=detail.solid.intersect(other.solid);
          try{assert.ok(Math.abs(overlap.volume())<1e-4,detail.name+' / '+other.name+' interior overlap '+overlap.volume()+' mm3');}
          finally{overlap.delete();}
        }
      }
    }finally{result.solids.forEach(part=>part.solid.delete());}
  }
});
