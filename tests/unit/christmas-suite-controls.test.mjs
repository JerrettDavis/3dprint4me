import assert from 'node:assert/strict';
import test from 'node:test';
import {readFile} from 'node:fs/promises';
import {getGenerator} from '../../public/assets/js/customize/registry.js';
import {validateParams} from '../../public/assets/js/customize/schema.js';
import {loadBuilder} from '../../customizer/generators/index.js';
import {loadEngine} from '../../customizer/framework/engine.js';
import {loadFont} from '../../customizer/framework/fonts.js';
import {buildModel} from '../../customizer/framework/model.js';
import {partSection} from '../../customizer/framework/sections.js';

const wasm=await loadEngine();
test('new text generators route unreadable fonts to the shared font control',()=>{
  for(const [id,message,field] of [['holiday-gift-box','The lid name does not fit','name'],['winter-scene-kit','The scene sign does not fit','name'],['holiday-countdown','The display title does not fit','title']]) {
    const generator=getGenerator(id);
    assert.equal(generator.errorField("That installed font couldn't be read. Try another font."),'font');
    assert.equal(generator.errorField(message),field);
  }
});
for(const [id,name,section] of [['winter-scene-kit','Scene base','size'],['holiday-countdown','Countdown display','size']]) {
  test(`${id} built main part maps to its settings section`,async()=>{
    const generator=getGenerator(id),{default:build}=await loadBuilder[id]();
    const params=validateParams(generator,{}).value;
    const font=await loadFont({fontId:params.font,fetchImpl:async path=>{
      const bytes=await readFile(new URL(`../../customizer/static/fonts/${path.split('/').pop()}`,import.meta.url));
      return {ok:true,arrayBuffer:async()=>bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength)};
    }});
    const result=await buildModel({...generator,build},params,{wasm,font});
    const part=result.parts.find(p=>p.name===name);
    assert.ok(part,'expected selectable main part is absent');
    assert.equal(partSection(generator,part.name),section);
  });
}
