import assert from 'node:assert/strict';
import test from 'node:test';
import { existsSync } from 'node:fs';
import { loadEngine } from '../../customizer/framework/engine.js';
import { validateParams } from '../../public/assets/js/customize/schema.js';
import { buildModel } from '../../customizer/framework/model.js';
import { trackLiveObjects } from '../support/manifold-live.mjs';
import { normalizeCustomization } from '../../lib/customization/domain.js';
import { unzipSync,strFromU8 } from 'fflate';
import { getGenerator } from '../../public/assets/js/customize/registry.js';
import { loadBuilder } from '../../customizer/generators/index.js';

const modules = async () => {
  const [{default: definition}, dimensions] = await Promise.all([
    import('../../public/assets/js/customize/generators/holiday-gift-box.js'),
    import('../../public/assets/js/customize/holiday-gift-box.js')
  ]);
  return { definition, ...dimensions };
};
const configured = (definition, overrides = {}) => {
  const result = validateParams(definition, overrides);
  assert.ok(result.ok, result.errors.join('; '));
  return result.value;
};

test('gift-box is reachable through the public and worker registries',async()=>{
  assert.equal(getGenerator('holiday-gift-box')?.id,'holiday-gift-box');
  assert.equal(typeof loadBuilder['holiday-gift-box'],'function');
});

test('Christmas gift-box definition and dimension contract are available', () => {
  assert.ok(existsSync(new URL('../../public/assets/js/customize/generators/holiday-gift-box.js', import.meta.url)), 'gift-box definition is missing');
  assert.ok(existsSync(new URL('../../public/assets/js/customize/holiday-gift-box.js', import.meta.url)), 'gift-box dimensions are missing');
});

test('gift-box dimensions describe guaranteed cavity and one-sided lid clearance', async () => {
  const { definition, giftBoxDimensions } = await modules();
  const d = giftBoxDimensions(configured(definition));
  assert.deepEqual(d.cavity, [65, 90, 25]);
  assert.equal(d.floor, 2);
  assert.equal(d.bodyHeight, 27);
  assert.equal(d.skirtHeight, 4);
  assert.equal(d.clearance, 0.3);
  assert.deepEqual(d.outer, [70.6, 95.6]);
  assert.ok(d.layout.every(v => v <= 216));
});

test('gift-box rejects card mismatch and oversized layouts on fields', async () => {
  const { definition } = await modules();
  assert.ok(validateParams(definition, {insert:'gift-card',inner_width_mm:40}).fieldErrors.inner_width_mm);
  assert.ok(validateParams(definition, {shape:'stocking',inner_width_mm:100,inner_length_mm:130}).fieldErrors.inner_width_mm);
  assert.ok(validateParams(definition, {insert:'gift-card'}).ok);
  assert.ok(validateParams(definition, {lid_clearance_mm:0.7}).fieldErrors.lid_clearance_mm);
  for (const preset of Object.values(definition.presets)) assert.ok(validateParams(definition,preset).ok);
});

test('gift-box solids preserve usable envelope, open cavity, lid gap and detached print layout', async () => {
  const { definition } = await modules();
  const { default: build } = await import('../../customizer/generators/holiday-gift-box/build.js');
  const wasm = await loadEngine();
  for (const shape of ['present','evergreen','stocking']) {
    const p=configured(definition,{shape});
    const result=await build(p,{wasm});
    const solids=result.solids.map(s=>s.solid);
    const t=[];
    try {
      const body=result.solids.find(s=>s.name==='Box body').solid;
      const lid=result.solids.find(s=>s.name==='Lid').solid;
      assert.equal(body.status(),'NoError');
      assert.equal(lid.status(),'NoError');
      assert.ok(body.volume()>0 && lid.volume()>0);
      const blank=wasm.Manifold.cube([64.98,89.98,24.98],true);t.push(blank);
      const cavity=blank.translate([0,0,14.5]);t.push(cavity);
      const overlap=body.intersect(cavity);t.push(overlap);
      assert.ok(overlap.volume()<1e-5, `${shape}: requested cavity is obstructed`);
      const b=body.boundingBox(),l=lid.boundingBox();
      assert.equal(b.min[2],0);
      assert.equal(l.min[2],0);
      assert.ok(l.min[0]-b.max[0]>=3.999,`${shape}: lid overlaps print layout`);
      assert.ok(l.max[0]-b.min[0]<=216);
      assert.ok(b.max[1]-b.min[1]<=216);
      const components=body.decompose();try {assert.equal(components.length,1);}finally{components.forEach(s=>s.delete());}
    } finally { [...t,...solids].forEach(s=>s.delete()); }
  }
});

test('assembled gift-box lid retains each specified gap and its pieces have no volumetric overlap', async () => {
  const {definition}=await modules();
  const {default:build}=await import('../../customizer/generators/holiday-gift-box/build.js');
  const wasm=await loadEngine();
  for(const shape of ['present','evergreen','stocking'])for(const gap of [0.15,0.3,0.6]) {
    const p=configured(definition,{shape,lid_clearance_mm:gap,name:'Noel'});
    const result=await build(p,{wasm,presentation:true});
    const temps=[];
    try {
      const lid=result.solids.find(s=>s.name==='Lid').solid;
      const slice=lid.slice(25);temps.push(slice);
      if(shape==='present')assert.ok(Math.abs(slice.bounds().max[0]-(32.5-gap))<1e-5);
      for(let i=0;i<result.solids.length;i++)for(let j=i+1;j<result.solids.length;j++) {
        const overlap=result.solids[i].solid.intersect(result.solids[j].solid);temps.push(overlap);
        assert.ok(Math.abs(overlap.volume())<1e-4,`${result.solids[i].name}/${result.solids[j].name}`);
      }
      assert.ok(result.solids.find(s=>s.name==='Name'));
    } finally {[...temps,...result.solids.map(s=>s.solid)].forEach(s=>s.delete());}
  }
});

test('gift-box builds and failures release all temporary WASM objects', async () => {
  const {definition}=await modules();
  const {default:build}=await import('../../customizer/generators/holiday-gift-box/build.js');
  const wasm=await loadEngine();
  const guard=trackLiveObjects(wasm);
  try {
    for(const overrides of [{name:'Noel'},{insert:'gift-card'},{shape:'evergreen'},{shape:'stocking'},{model_kind:'fit'}]) {
      const result=await build(configured(definition,overrides),{wasm:guard.ctxWasm});
      assert.equal(guard.live.size,result.solids.length);
      result.solids.forEach(s=>s.solid.delete());
      assert.equal(guard.live.size,0);
    }
    await assert.rejects(build(configured(definition,{name:'Noel',font:'pacifico'}),{wasm:guard.ctxWasm}),/font is not loaded/);
    assert.equal(guard.live.size,0);
  } finally {guard.restore();}
});

test('gift-box printable 3MF preserves every part and server validates the same provenance', async () => {
  const {definition}=await modules();
  const {default:build}=await import('../../customizer/generators/holiday-gift-box/build.js');
  const wasm=await loadEngine(),p=configured(definition,{name:'Noel',insert:'gift-card'});
  const output=await buildModel({...definition,build},p,{wasm});
  assert.equal(output.parts.length,6);
  assert.equal(output.filename,'holiday-gift-box-present.3mf');
  const contents=Object.values(unzipSync(output.data)).map(strFromU8).join('\n');
  for(const name of ['Box body','Box wrapping bands','Lid','Lid ribbon','Name','Gift bow'])assert.ok(contents.includes(name));
  const provenance=normalizeCustomization({generatorId:definition.id,generatorVersion:1,params:p},{getGenerator:()=>definition});
  assert.equal(provenance.params.name,'Noel');
  assert.throws(()=>normalizeCustomization({generatorId:definition.id,generatorVersion:1,params:{...p,lid_clearance_mm:9}},{getGenerator:()=>definition}),/invalid/i);
});

test('gift-box coupon alone matches the selected lid gap without exporting the whole box', async () => {
  const { definition } = await modules();
  const { default: build } = await import('../../customizer/generators/holiday-gift-box/build.js');
  const wasm=await loadEngine();
  for (const gap of [0.15,0.6]) {
    const p=configured(definition,{model_kind:'fit',lid_clearance_mm:gap});
    const result=await build(p,{wasm});
    try {
      assert.equal(result.solids.length,2);
      assert.match(result.filenameBase,/fit/);
      assert.ok(result.solids.every(s=>/coupon/i.test(s.name)));
      assert.ok(result.solids.every(s=>s.solid.volume()>0));
    } finally {result.solids.forEach(s=>s.solid.delete());}
  }
});
