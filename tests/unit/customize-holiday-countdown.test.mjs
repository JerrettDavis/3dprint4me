import assert from 'node:assert/strict';
import test from 'node:test';
import {existsSync} from 'node:fs';
import {validateParams} from '../../public/assets/js/customize/schema.js';
import {loadEngine} from '../../customizer/framework/engine.js';
import {trackLiveObjects} from '../support/manifold-live.mjs';
import {getGenerator} from '../../public/assets/js/customize/registry.js';
import {loadBuilder} from '../../customizer/generators/index.js';
import {readFileSync} from 'node:fs';
import * as opentype from 'opentype.js';

const fontBytes=readFileSync(new URL('../../customizer/static/fonts/Poppins-Bold.ttf',import.meta.url));
const defaultFont=(opentype.parse ?? opentype.default.parse)(fontBytes.buffer.slice(fontBytes.byteOffset,fontBytes.byteOffset+fontBytes.byteLength));

test('countdown is discoverable and loads its own builder',()=>{
  assert.equal(getGenerator('holiday-countdown')?.id,'holiday-countdown');
  assert.equal(typeof loadBuilder['holiday-countdown'],'function');
});

test('holiday countdown has a dedicated generator',()=>{
  assert.ok(existsSync(new URL('../../public/assets/js/customize/generators/holiday-countdown.js',import.meta.url)),'countdown definition is missing');
});

test('tile-set and fit previews keep printable layout instead of floating on an absent display',async()=>{
  const {default:g}=await import('../../public/assets/js/customize/generators/holiday-countdown.js');
  const {default:build}=await import('../../customizer/generators/holiday-countdown/build.js');
  const wasm=await loadEngine();
  for(const model_kind of ['tiles','fit']){
    const {value}=validateParams(g,{model_kind}),result=await build(value,{wasm,font:defaultFont,presentation:true});
    try{for(const {solid}of result.solids)assert.ok(solid.boundingBox().max[2]<10);}finally{result.solids.forEach(s=>s.solid.delete());}
  }
});

test('countdown cleanup covers all selected outputs and font failure after allocating a tile',async()=>{
  const {default:g}=await import('../../public/assets/js/customize/generators/holiday-countdown.js');
  const {default:build}=await import('../../customizer/generators/holiday-countdown/build.js');
  const wasm=await loadEngine(),guard=trackLiveObjects(wasm);
  try{
    for(const model_kind of ['complete','body','tiles','fit']){
      const {value}=validateParams(g,{model_kind}),result=await build(value,{wasm:guard.ctxWasm,font:defaultFont});
      assert.equal(guard.live.size,result.solids.length);
      result.solids.forEach(s=>s.solid.delete());assert.equal(guard.live.size,0);
    }
    const {value}=validateParams(g,{model_kind:'tiles',font:'pacifico'});
    assert.throws(()=>build(value,{wasm:guard.ctxWasm}),/font is not loaded/);
    assert.equal(guard.live.size,0);
  }finally{guard.restore();}
});

test('countdown includes every day, Christmas tile, retained marker and stand without overlapping print boxes',async()=>{
  const {default:g}=await import('../../public/assets/js/customize/generators/holiday-countdown.js');
  const {countdownLayout}=await import('../../public/assets/js/customize/holiday-countdown.js');
  for(const style of ['tree','mantel'])for(const days of [12,24,25]) {
    const checked=validateParams(g,{style,days:String(days),width_mm:days===25?190:160,marked_day:days});assert.ok(checked.ok,checked.errors.join('; '));
    const layout=countdownLayout(checked.value);
    const tiles=layout.parts.filter(p=>p.type==='tile');
    assert.equal(tiles.filter(p=>p.day>0).length,days);
    assert.equal(new Set(tiles.filter(p=>p.day>0).map(p=>p.day)).size,days);
    assert.equal(tiles.filter(p=>p.day===0).length,1);
    assert.equal(layout.parts.filter(p=>p.type==='marker').length,1);
    assert.equal(layout.parts.filter(p=>p.type==='stand').length,1);
    assert.ok(layout.fits);
    for(let i=0;i<layout.parts.length;i++)for(let j=i+1;j<layout.parts.length;j++) {
      const a=layout.parts[i],b=layout.parts[j];
      const overlapX=Math.min(a.box[0]+a.size[0],b.box[0]+b.size[0])-Math.max(a.box[0],b.box[0]);
      const overlapY=Math.min(a.box[1]+a.size[1],b.box[1]+b.size[1])-Math.max(a.box[1],b.box[1]);
      assert.ok(overlapX<=0||overlapY<=0,'print pieces overlap');
    }
  }
});

test('countdown model-kind outputs never silently omit numbered tiles',async()=>{
  const {default:g}=await import('../../public/assets/js/customize/generators/holiday-countdown.js');
  const {countdownLayout}=await import('../../public/assets/js/customize/holiday-countdown.js');
  for(const model_kind of ['complete','body','tiles','fit']) {
    const checked=validateParams(g,{model_kind});assert.ok(checked.ok,checked.errors.join('; '));
    const layout=countdownLayout(checked.value),tiles=layout.parts.filter(p=>p.type==='tile');
    if(model_kind==='complete'||model_kind==='tiles')assert.equal(tiles.filter(p=>p.day>0).length,24);
    if(model_kind==='body')assert.equal(tiles.length,0);
    if(model_kind==='fit')assert.equal(tiles.length,1);
  }
});

test('countdown geometry builds all real pieces and assembled tracks clear tiles and marker',async()=>{
  const {default:g}=await import('../../public/assets/js/customize/generators/holiday-countdown.js');
  const {default:build}=await import('../../customizer/generators/holiday-countdown/build.js');
  const wasm=await loadEngine(),{value}=validateParams(g,{});
  const result=await build(value,{wasm,font:defaultFont,presentation:true});
  try {
    assert.equal(result.solids.filter(s=>/^Day \d+ tile$/.test(s.name)).length,24);
    assert.ok(result.solids.some(s=>s.name==='Christmas tile'));
    assert.ok(result.solids.some(s=>s.name==='Day marker'));
    for(const {solid}of result.solids){assert.equal(solid.status(),'NoError');assert.ok(solid.volume()>0);}
    const board=result.solids.find(s=>s.name==='Countdown display').solid;
    for(const part of result.solids.filter(s=>/^Day \d+ tile$/.test(s.name)||s.name==='Day marker'||s.name==='Stand')) {
      const overlap=board.intersect(part.solid);try{assert.ok(Math.abs(overlap.volume())<1e-4,part.name);}finally{overlap.delete();}
    }
  }finally{result.solids.forEach(s=>s.solid.delete());}
});
