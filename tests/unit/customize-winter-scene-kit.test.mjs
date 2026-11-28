import {sceneKitLayout} from '../../public/assets/js/customize/winter-scene-kit.js';
import assert from 'node:assert/strict';
import test from 'node:test';
import {existsSync} from 'node:fs';
import {validateParams} from '../../public/assets/js/customize/schema.js';
import {loadEngine} from '../../customizer/framework/engine.js';
import {trackLiveObjects} from '../support/manifold-live.mjs';
import {getGenerator} from '../../public/assets/js/customize/registry.js';
import {loadBuilder} from '../../customizer/generators/index.js';

test('winter scene kit is discoverable and has a worker builder',()=>{
  assert.equal(getGenerator('winter-scene-kit')?.id,'winter-scene-kit');
  assert.equal(typeof loadBuilder['winter-scene-kit'],'function');
});

test('winter scene kit has its own parametric definition and layout',()=>{
  assert.ok(existsSync(new URL('../../public/assets/js/customize/generators/winter-scene-kit.js',import.meta.url)),'scene kit definition is missing');
  assert.ok(existsSync(new URL('../../public/assets/js/customize/winter-scene-kit.js',import.meta.url)),'scene kit layout is missing');
});

test('assembled scene slots clear their actual tabs without intersecting neighboring pieces',async()=>{
  const {default:g}=await import('../../public/assets/js/customize/generators/winter-scene-kit.js');
  const {default:build}=await import('../../customizer/generators/winter-scene-kit/build.js');
  const wasm=await loadEngine();
  for(const scene of ['reindeer-sleigh','gingerbread-house','winter-village']) {
    const {value}=validateParams(g,{scene});
    const result=await build(value,{wasm,presentation:true});
    try {
      for(let i=0;i<result.solids.length;i++)for(let j=i+1;j<result.solids.length;j++) {
        const overlap=result.solids[i].solid.intersect(result.solids[j].solid);
        try{assert.ok(Math.abs(overlap.volume())<1e-4,`${scene}: ${result.solids[i].name}/${result.solids[j].name} intersect`);}finally{overlap.delete();}
      }
    }finally{result.solids.forEach(s=>s.solid.delete());}
  }
});

test('scene coupons and writing builds release temporaries, including font failures',async()=>{
  const {default:g}=await import('../../public/assets/js/customize/generators/winter-scene-kit.js');
  const {default:build}=await import('../../customizer/generators/winter-scene-kit/build.js');
  const wasm=await loadEngine(),guard=trackLiveObjects(wasm);
  try {
    for(const overrides of [{name:'Noel'},{scene:'gingerbread-house'},{scene:'winter-village'},{model_kind:'fit'}]) {
      const {value}=validateParams(g,overrides),result=await build(value,{wasm:guard.ctxWasm});
      assert.equal(guard.live.size,result.solids.length);
      result.solids.forEach(s=>s.solid.delete());assert.equal(guard.live.size,0);
    }
    const {value}=validateParams(g,{name:'Noel',font:'pacifico'});
    await assert.rejects(build(value,{wasm:guard.ctxWasm}),/sign font is not loaded/);
    assert.equal(guard.live.size,0);
  } finally {guard.restore();}
});

test('the base sign remains outside the gable mounting slots at minimum scene size',async()=>{
  const {default:g}=await import('../../public/assets/js/customize/generators/winter-scene-kit.js');
  const {default:build}=await import('../../customizer/generators/winter-scene-kit/build.js');
  const {sceneKitLayout}=await import('../../public/assets/js/customize/winter-scene-kit.js');
  const wasm=await loadEngine(),{value}=validateParams(g,{scene:'gingerbread-house',width_mm:100,name:'WWWWWWWWWWWWWWWW'}),layout=sceneKitLayout(value);
  const result=await build(value,{wasm,presentation:true});
  const sign=result.solids.find(s=>s.name==='Name sign').solid;
  try {
    for(const cut of layout.parts[0].cuts) {
      const raw=wasm.CrossSection.ofPolygons([cut]),slot=raw.extrude(value.thickness_mm+1),overlap=sign.intersect(slot);
      try{assert.ok(Math.abs(overlap.volume())<1e-5,'writing crosses a gable slot');}finally{[raw,slot,overlap].forEach(s=>s.delete());}
    }
  }finally{result.solids.forEach(s=>s.solid.delete());}
});

test('scene kits enumerate every required piece and pair each tab with a matching slot',async()=>{
  const {default:g}=await import('../../public/assets/js/customize/generators/winter-scene-kit.js');
  const {sceneKitLayout}=await import('../../public/assets/js/customize/winter-scene-kit.js');
  for(const scene of ['reindeer-sleigh','gingerbread-house','winter-village']) {
    const checked=validateParams(g,{scene});assert.ok(checked.ok,checked.errors.join('; '));
    const layout=sceneKitLayout(checked.value);
    assert.ok(layout.parts.length>3);
    assert.equal(new Set(layout.parts.map(p=>p.name)).size,layout.parts.length);
    assert.ok(layout.mates.length>=4);
    for(const mate of layout.mates) {
      assert.ok(Math.abs(mate.slot[0]-mate.tab[0]-0.2)<1e-8);
      assert.ok(Math.abs(mate.slot[1]-mate.tab[1]-0.2)<1e-8);
      assert.ok(mate.engagement>=2.4);
    }
    assert.ok(layout.bounds.every(v=>v<=216));
    if(scene==='gingerbread-house')assert.equal(layout.parts.filter(p=>/roof/i.test(p.name)).length,2);
    if(scene==='winter-village')assert.equal(layout.parts.filter(p=>/roof/i.test(p.name)).length,6);
  }
});

test('scene kit solids are flat closed pieces and assembly preserves their volume',async()=>{
  const {default:g}=await import('../../public/assets/js/customize/generators/winter-scene-kit.js');
  const {default:build}=await import('../../customizer/generators/winter-scene-kit/build.js');
  const wasm=await loadEngine();
  for(const scene of ['reindeer-sleigh','gingerbread-house','winter-village']) {
    const {ok,value,errors}=validateParams(g,{scene});assert.ok(ok,errors.join('; '));
    const print=await build(value,{wasm}),display=await build(value,{wasm,presentation:true});
    try {
      assert.equal(print.solids.length,display.solids.length);
      // A material cap may start above the bed; the complete physical panel
      // must still be one closed, bed-backed piece.
      const layout=sceneKitLayout(value);
      for(const panel of layout.parts){
        const colors=print.solids.filter(part=>part.name===panel.name||part.name.startsWith(panel.name+' '));
        const joined=wasm.Manifold.union(colors.map(part=>part.solid)),components=joined.decompose();
        try{assert.equal(joined.status(),'NoError');assert.ok(Math.abs(joined.boundingBox().min[2])<1e-6,panel.name);assert.equal(components.filter(c=>c.volume()>1e-8).length,1,panel.name);}
        finally{components.forEach(c=>c.delete());joined.delete();}
      }
      for(let i=0;i<print.solids.length;i++) {
        const solid=print.solids[i].solid;
        assert.equal(solid.status(),'NoError');
        assert.ok(solid.volume()>0);
        assert.ok(solid.boundingBox().min[2]>=-1e-6);
        assert.ok(Math.abs(solid.volume()-display.solids[i].solid.volume())<1e-4);
        const components=solid.decompose();try{assert.ok(components.every(c=>c.volume()>-1e-4),print.solids[i].name);}finally{components.forEach(s=>s.delete());}
      }
    } finally {[...print.solids,...display.solids].forEach(s=>s.solid.delete());}
  }
});
