import assert from 'node:assert/strict';
import test from 'node:test';
import {readFile} from 'node:fs/promises';
import {loadEngine} from '../../customizer/framework/engine.js';
import {loadFont} from '../../customizer/framework/fonts.js';
import {validateParams} from '../../public/assets/js/customize/schema.js';
import ornament from '../../public/assets/js/customize/generators/holiday-ornament.js';
import build from '../../customizer/generators/holiday-ornament/build.js';
const wasm=await loadEngine();
test('sledding rider has a readable contrasting eye in the light face while retaining a solid backing',async()=>{
 const checked=validateParams(ornament,{...ornament.presets.sledding});assert.ok(checked.ok);
 const p=checked.value,font=await loadFont({fontId:p.font,fetchImpl:async path=>new Response(await readFile(new URL(`../../customizer/static/fonts/${path.split('/').pop()}`,import.meta.url)))});
 const result=await build(p,{wasm,font});
 const snow=result.solids.find(s=>s.name==='Snow and border').solid.slice(3.2);
 const plate=result.solids.find(s=>s.name==='Ornament').solid.slice(1);
 const eye=wasm.CrossSection.circle(.3,24),eyeAt=eye.translate([-3.7,14.2]);
 const face=wasm.CrossSection.circle(.3,24),faceAt=face.translate([-6.2,14]);
 const snowEye=snow.intersect(eyeAt),snowFace=snow.intersect(faceAt),plateEye=plate.intersect(eyeAt);
 try{assert.ok(snowEye.area()<.001,'eye should reveal the dark background through the light face');assert.ok(snowFace.area()>.2,'face remains filled');assert.ok(plateEye.area()>.2,'eye is backed, not a hole in the ornament');}
 finally{[snowEye,snowFace,plateEye,eyeAt,eye,faceAt,face,snow,plate].forEach(x=>x.delete());result.solids.forEach(x=>x.solid.delete());}
});


test('openwork ring and trees avoid tiny trapped triangular voids',async()=>{
 for(const scene of ['woodland-cutout','snowflake-lace']){
  const p=validateParams(ornament,ornament.presets[scene]).value;
  const font=await loadFont({fontId:p.font,fetchImpl:async path=>new Response(await readFile(new URL(`../../customizer/static/fonts/${path.split('/').pop()}`,import.meta.url)))});
  const result=await build(p,{wasm,font}),section=result.solids[0].solid.slice(1),interior=wasm.CrossSection.circle(35.5,128),open=interior.subtract(section),holes=open.decompose();
  try {
   const tiny=holes.filter(h=>{const b=h.bounds(),cx=(b.min[0]+b.max[0])/2,cy=(b.min[1]+b.max[1])/2;
    return scene==='snowflake-lace'?Math.abs(cx)>27&&cy>17&&cy<22&&h.area()<2.3:cx>27&&cy>-7&&cy<3&&h.area()<2;});
   assert.equal(tiny.length,0,`${scene}: ${tiny.length} isolated, difficult-to-read slivers`);
  }finally{holes.forEach(h=>h.delete());[open,interior,section].forEach(h=>h.delete());result.solids.forEach(s=>s.solid.delete());}
 }
});
