import assert from 'node:assert/strict';
import test from 'node:test';
import {existsSync} from 'node:fs';
import {validateParams} from '../../public/assets/js/customize/schema.js';
import {loadEngine} from '../../customizer/framework/engine.js';
import {trackLiveObjects} from '../support/manifold-live.mjs';
import {getGenerator} from '../../public/assets/js/customize/registry.js';
import {loadBuilder} from '../../customizer/generators/index.js';
import {applyDesign} from '../../customizer/framework/designs.js';

test('three-ring starting design sets its promised size and count while preserving bearing fit',()=>{
  const g=getGenerator('holiday-spinner');
  const current=validateParams(g,{clearance_mm:0.5}).value;
  const result=applyDesign(g,g.designs.find(d=>d.id==='three-rings'),current);
  assert.equal(result.size_mm,110);
  assert.equal(result.ring_count,3);
  assert.equal(result.clearance_mm,0.5);
});

test('spinner is discoverable and has a worker builder',()=>{
  assert.equal(getGenerator('holiday-spinner')?.id,'holiday-spinner');
  assert.equal(typeof loadBuilder['holiday-spinner'],'function');
});

test('holiday spinner has a dedicated captured-bearing generator',()=>{
  assert.ok(existsSync(new URL('../../public/assets/js/customize/generators/holiday-spinner.js',import.meta.url)),'spinner definition is missing');
});

test('all center motifs and the matching bearing coupon release temporary objects',async()=>{
  const {default:g}=await import('../../public/assets/js/customize/generators/holiday-spinner.js');
  const {spinnerMechanics}=await import('../../public/assets/js/customize/holiday-spinner.js');
  const {default:build}=await import('../../customizer/generators/holiday-spinner/build.js');
  const wasm=await loadEngine(),guard=trackLiveObjects(wasm);
  try{
    for(const overrides of [{center:'star'},{center:'snowflake',silhouette:'bauble'},{center:'gift'},{attachment:'none'},{model_kind:'fit'}]) {
      const checked=validateParams(g,overrides);assert.ok(checked.ok,checked.errors.join('; '));
      const result=build(checked.value,{wasm:guard.ctxWasm});
      assert.equal(guard.live.size,result.solids.length);
      for(const part of result.solids){const pieces=part.solid.decompose();try{assert.equal(pieces.length,1,part.name);}finally{pieces.forEach(s=>s.delete());}}
      if(overrides.model_kind==='fit') {
        assert.equal(result.solids.length,2);assert.match(result.filenameBase,/fit/);
        const full=spinnerMechanics(validateParams(g,{}).value),sample=spinnerMechanics(checked.value);
        for(const field of ['headRadius','headDepth','cavityRadius','neckRadius','depth','z'])assert.equal(sample[field],full[field]);
        assert.ok(Math.abs(sample.parts[0].outer-sample.parts[0].inner-full.wall)<1e-8,'coupon must reproduce the full socket wall');
        const bounds=result.solids[0].solid.boundingBox();
        assert.ok(Math.abs(bounds.max[0]-bounds.min[0]-2*(10+full.wall))<1e-5,'actual coupon shell must preserve the wall');
      }
      result.solids.forEach(s=>s.solid.delete());assert.equal(guard.live.size,0);
    }
    assert.throws(()=>build({...validateParams(g,{}).value,size_mm:70,ring_count:3},{wasm:guard.ctxWasm}),/Increase the body size/);
    assert.equal(guard.live.size,0);
  }finally{guard.restore();}
});

test('spinner constraints preserve walls, retained ball heads and valid ring counts',async()=>{
  const {default:g}=await import('../../public/assets/js/customize/generators/holiday-spinner.js');
  const {spinnerMechanics}=await import('../../public/assets/js/customize/holiday-spinner.js');
  for(const clearance_mm of [0.25,0.5]){
    const checked=validateParams(g,{clearance_mm});assert.ok(checked.ok);
    const m=spinnerMechanics(checked.value);
    assert.equal(m.parts.length,4);assert.equal(m.couples.length,3);
    // A retaining lip wide enough for a 0.4 mm line over two 0.2 mm layers.
    for(const height of [0,0.2,0.4])assert.ok(m.headRadius-Math.sqrt(m.cavityRadius**2-(m.z-height)**2)>=0.4);
    assert.ok(m.wall-m.headDepth-m.cavityRadius>=1.6);
    assert.ok(m.neckRadius*2>=1.6);
  }
  assert.ok(validateParams(g,{size_mm:70,ring_count:3}).fieldErrors.ring_count);
});

test('spinner moving pieces stay connected, clear their neighbors and turn through full rotations',async()=>{
  const {default:g}=await import('../../public/assets/js/customize/generators/holiday-spinner.js');
  const {spinnerMechanics}=await import('../../public/assets/js/customize/holiday-spinner.js');
  const {default:build}=await import('../../customizer/generators/holiday-spinner/build.js');
  const wasm=await loadEngine();
  for(const silhouette of ['star','evergreen','bauble']) {
    const checked=validateParams(g,{silhouette,size_mm:110,ring_count:3});assert.ok(checked.ok,checked.errors.join('; '));
    const p=checked.value,m=spinnerMechanics(p),result=await build(p,{wasm});
    try {
      assert.equal(result.solids.length,5);
      const frameBounds=result.solids[0].solid.boundingBox();
      assert.ok(Math.abs(frameBounds.max[0]-frameBounds.min[0]-p.size_mm)<1e-4,`${silhouette} body size is not its promised width`);
      for(const {solid,name}of result.solids){
        assert.equal(solid.status(),'NoError');
        assert.ok(Math.abs(solid.boundingBox().min[2])<1e-5);
        const components=solid.decompose();try{assert.equal(components.length,1,name);}finally{components.forEach(s=>s.delete());}
      }
      for(const joint of m.couples) {
        const parent=result.solids[joint.parent].solid,child=result.solids[joint.child].solid;
        assert.ok(parent.minGap(child,p.clearance_mm)>=p.clearance_mm-0.005);
        for(const angle of [0,30,60,90,180,270,360]) {
          const centered=child.translate([0,0,-m.z]),turned=centered.rotate(joint.axis==='x'?[angle,0,0]:[0,angle,0]),placed=turned.translate([0,0,m.z]),overlap=parent.intersect(placed);
          try{assert.ok(Math.abs(overlap.volume())<1e-4,`${silhouette} joint ${joint.child} collides at ${angle}`);}finally{[centered,turned,placed,overlap].forEach(s=>s.delete());}
        }
      }
    }finally{result.solids.forEach(s=>s.solid.delete());}
  }
});
