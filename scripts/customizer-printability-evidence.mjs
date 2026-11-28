// Offline house fixtures only. Never serialize sensitive parameters into the manifest.
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {resolve} from 'node:path';
import {GENERATORS} from '../public/assets/js/customize/registry.js';
import {validateParams} from '../public/assets/js/customize/schema.js';
import {loadBuilder} from '../customizer/generators/index.js';
import {loadEngine} from '../customizer/framework/engine.js';
import {loadFont} from '../customizer/framework/fonts.js';
import {buildModel} from '../customizer/framework/model.js';

const directory=resolve(process.argv[2]??'.private/customizer-printability');
const requested=process.argv.slice(3),generators=requested.length?requested.map(id=>{
  if(!Object.hasOwn(GENERATORS,id))throw new Error(`Unknown generator: ${id}`);
  return GENERATORS[id];
}):Object.values(GENERATORS);
await mkdir(directory,{recursive:true});
const wasm=await loadEngine(),models=[];
for(const generator of generators){
  // Exercise Wi-Fi geometry without creating or recording a password.
  const checked=validateParams(generator,generator.id==='wifi-tag'?{security:'nopass'}:{});
  if(!checked.ok)throw new Error(`${generator.id}: invalid default fixture`);
  const font=await loadFont({fontId:checked.value.font,fetchImpl:async path=>{
    const bytes=await readFile(new URL(`../customizer/static/fonts/${path.split('/').pop()}`,import.meta.url));
    return {ok:true,arrayBuffer:async()=>bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength)};
  }});
  const {default:build}=await loadBuilder[generator.id]();
  const model=await buildModel({...generator,build},checked.value,{wasm,font});
  const filename=`${generator.id}.3mf`;
  await writeFile(resolve(directory,filename),model.data);
  models.push({id:generator.id,filename,sha256:createHash('sha256').update(model.data).digest('hex'),metrics:model.metrics,warnings:model.warnings});
  console.log(`${generator.id}: exported`);
}
await writeFile(resolve(directory,'models.json'),JSON.stringify({version:1,models},null,2)+'\n');
