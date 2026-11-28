import assert from 'node:assert/strict';
import test from 'node:test';
import {readFile} from 'node:fs/promises';
import {loadEngine} from '../../customizer/framework/engine.js';
import {loadFont} from '../../customizer/framework/fonts.js';
import {validateParams} from '../../public/assets/js/customize/schema.js';
import pumpkin from '../../public/assets/js/customize/generators/pumpkin.js';
import ornament from '../../public/assets/js/customize/generators/holiday-ornament.js';
import buildPumpkin from '../../customizer/generators/pumpkin/build.js';
import buildOrnament from '../../customizer/generators/holiday-ornament/build.js';
import {trackLiveObjects} from '../support/manifold-live.mjs';

const defaults=g=>Object.fromEntries(Object.entries(g.schema).map(([key,field])=>[key,field.default]));
const parametric={...defaults(pumpkin),body_source:'parametric',topper:'none'};

test('sealed hollow pumpkin rejects inaccessible supports with an opening field error',()=>{
  for(const face of ['none','cute'])for(const face_style of ['inlay','engraved','cutout']) {
    if(face!=='none'&&face_style==='cutout')continue;
    const checked=validateParams(pumpkin,{...parametric,style:'hollow',opening:'closed',face,face_style});
    assert.ok(checked.fieldErrors.opening,`${face}/${face_style}: sealed roof supports cannot be removed`);
    assert.match(checked.fieldErrors.opening,/open|cut-through/i);
    assert.equal(pumpkin.errorField(checked.fieldErrors.opening),'opening');
  }
});

test('pumpkin guard preserves accessible shells and ignores inactive reference/solid settings',()=>{
  for(const overrides of [
    {style:'hollow',opening:'top',face:'none'},
    {style:'hollow',opening:'bottom',face:'none'},
    {style:'hollow',opening:'closed',face:'traditional',face_style:'cutout'},
    {style:'hollow',opening:'closed',face:'none',decoration:'lattice'},
    {style:'bowl',opening:'closed',face:'none',wall_mm:2.4},
    {style:'vase',opening:'closed',face:'none'},
    {style:'solid',opening:'closed',face:'none'},
    {body_source:'reference',style:'hollow',opening:'closed',face:'none'}
  ]) {
    const checked=validateParams(pumpkin,{...parametric,...overrides});
    assert.ok(checked.ok,`${JSON.stringify(overrides)}: ${checked.errors.join('; ')}`);
  }
});

test('ornament rejects only active raised rear years and guides customers to flat-back finishes',()=>{
  const checked=validateParams(ornament,{year:'2026',year_side:'rear',year_finish:'raised'});
  assert.ok(checked.fieldErrors.year_finish);
  assert.match(checked.fieldErrors.year_finish,/engraved|cut.through/i);
  for(const overrides of [
    {year:'',year_side:'rear',year_finish:'raised'},
    {year:'2026',year_side:'front',year_finish:'raised'},
    {year:'2026',year_side:'rear',year_finish:'engraved'},
    {year:'2026',year_side:'rear',year_finish:'cut-through'}
  ])assert.ok(validateParams(ornament,overrides).ok,JSON.stringify(overrides));
});

test('direct builders reject inaccessible-support states without retaining geometry',async()=>{
  const wasm=await loadEngine(),guard=trackLiveObjects(wasm);
  const p={...defaults(ornament),year:'2026',year_side:'rear',year_finish:'raised'};
  const font=await loadFont({fontId:p.font,fetchImpl:async path=>new Response(await readFile(new URL(`../../customizer/static/fonts/${path.split('/').pop()}`,import.meta.url)))});
  try {
    await assert.rejects(()=>buildPumpkin({...parametric,style:'hollow',opening:'closed',face:'none'},{wasm:guard.ctxWasm}),/sealed hollow|traps.*supports/i);
    assert.equal(guard.live.size,0);
    await assert.rejects(()=>buildOrnament(p,{wasm:guard.ctxWasm,font}),/rear.*raised|raised.*rear/i);
    assert.equal(guard.live.size,0);
    const dormant=await buildOrnament({...p,year:' '},{wasm:guard.ctxWasm,font});
    try {
      assert.equal(dormant.solids[0].solid.boundingBox().min[2],0);
      assert.equal(dormant.slicerSettings?.enable_support,undefined,'an inactive year must not lift the base or enable supports');
    } finally {dormant.solids.forEach(s=>s.solid.delete());}
    assert.equal(guard.live.size,0);
  } finally {guard.restore();}
});

test('accessible sealed pumpkin cavities allow roof supports to start on their inner floor',async()=>{
  const wasm=await loadEngine();
  for(const overrides of [
    {face:'traditional',face_style:'cutout'},
    {face:'none',decoration:'lattice'}
  ]) {
    const checked=validateParams(pumpkin,{...parametric,style:'hollow',opening:'closed',...overrides});
    assert.ok(checked.ok,checked.errors.join('; '));
    const model=await buildPumpkin(checked.value,{wasm});
    try {
      assert.equal(model.slicerSettings.enable_support,'1');
      assert.equal(model.slicerSettings.support_on_build_plate_only,'0','closed floor prevents supports growing directly from the bed');
      assert.ok(model.warnings.some(w=>/inner floor/.test(w)&&/openings|face/.test(w)),'describe support placement and removal access');
    } finally {model.solids.forEach(s=>s.solid.delete());}
  }
});
