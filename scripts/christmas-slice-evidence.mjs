// Local house-model fixtures for offline slicer verification; never customer files.
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {fileURLToPath} from 'node:url';
import {join,resolve} from 'node:path';
import {getGenerator} from '../public/assets/js/customize/registry.js';
import {validateParams} from '../public/assets/js/customize/schema.js';
import {loadBuilder} from '../customizer/generators/index.js';
import {loadEngine} from '../customizer/framework/engine.js';
import {loadFont} from '../customizer/framework/fonts.js';
import {buildModel} from '../customizer/framework/model.js';

const root=fileURLToPath(new URL('../',import.meta.url));
const directory=resolve(process.argv[2]??join(root,'.private/christmas-slice-evidence'));
const ids=new Set(['holiday-gift-box','winter-scene-kit','christmas-tree','holiday-countdown','holiday-flexi','holiday-spinner']);
const recipes=JSON.parse(await readFile(new URL('product-render-recipes.json',import.meta.url),'utf8')).renders.filter(r=>ids.has(r.generator??r.id));
const cases=recipes.map(r=>({id:r.id,generator:r.generator??r.id,params:r.params}));
cases.push(
  {id:'box-small-thin',generator:'holiday-gift-box',params:{shape:'evergreen',inner_width_mm:40,inner_length_mm:60,inner_height_mm:15,wall_mm:1.6,lid_clearance_mm:0.15}},
  {id:'box-large-thick',generator:'holiday-gift-box',params:{inner_width_mm:95,inner_length_mm:130,inner_height_mm:50,wall_mm:3.2,lid_clearance_mm:0.6}},
  {id:'scene-small-thick',generator:'winter-scene-kit',params:{scene:'gingerbread-house',width_mm:100,thickness_mm:3.2,slot_clearance_mm:0.4}},
  {id:'scene-large-thin',generator:'winter-scene-kit',params:{scene:'winter-village',width_mm:180,thickness_mm:2,slot_clearance_mm:0.1}},
  {id:'tree-short-many-tiers',generator:'christmas-tree',params:{height_mm:70,diameter_mm:45,tiers:8,topper:'none'}},
  {id:'tree-tall-spiral-led',generator:'christmas-tree',params:{style:'spiral',height_mm:180,diameter_mm:100,twist_degrees:180,lighting:'led',light_diameter_mm:45,light_height_mm:35}},
  {id:'countdown-small',generator:'holiday-countdown',params:{style:'mantel',days:'12',marked_day:12,width_mm:140,tile_size_mm:14,slot_clearance_mm:0.1}},
  {id:'countdown-large-body',generator:'holiday-countdown',params:{style:'mantel',days:'25',marked_day:25,width_mm:200,tile_size_mm:20,slot_clearance_mm:0.4,model_kind:'body'}},
  {id:'countdown-large-tiles',generator:'holiday-countdown',params:{style:'mantel',days:'25',marked_day:25,width_mm:200,tile_size_mm:20,slot_clearance_mm:0.4,model_kind:'tiles'}},
  {id:'flexi-small-loop',generator:'holiday-flexi',params:{length_mm:80,body_segments:2,clearance_mm:0.25,attachment:'loop'}},
  {id:'flexi-large-five',generator:'holiday-flexi',params:{length_mm:140,body_segments:5,clearance_mm:0.5,attachment:'loop'}},
  {id:'spinner-small',generator:'holiday-spinner',params:{size_mm:70,ring_count:1,clearance_mm:0.25,attachment:'none'}},
  {id:'spinner-large-gift',generator:'holiday-spinner',params:{size_mm:110,ring_count:3,clearance_mm:0.5,center:'gift'}}
);
await mkdir(directory,{recursive:true});
const wasm=await loadEngine(),manifest={version:1,models:[],rejected:[]};
for(const fixture of cases) {
  const generator=getGenerator(fixture.generator),checked=validateParams(generator,fixture.params);
  if(!checked.ok){manifest.rejected.push({id:fixture.id,generator:fixture.generator,fieldErrors:checked.fieldErrors});continue;}
  const font=await loadFont({fontId:checked.value.font,fetchImpl:async path=>{
    const bytes=await readFile(new URL(`../customizer/static/fonts/${path.split('/').pop()}`,import.meta.url));
    return {ok:true,arrayBuffer:async()=>bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength)};
  }});
  const {default:build}=await loadBuilder[fixture.generator]();
  const model=await buildModel({...generator,build},checked.value,{wasm,font});
  const filename=`${fixture.id}.3mf`;
  await writeFile(join(directory,filename),model.data);
  manifest.models.push({id:fixture.id,generator:fixture.generator,filename,params:checked.value,sha256:createHash('sha256').update(model.data).digest('hex'),metrics:model.metrics,warnings:model.warnings});
  console.log(`${fixture.id}: ${model.metrics.part_count} material regions`);
}
await writeFile(join(directory,'models.json'),JSON.stringify(manifest,null,2)+'\n');
console.log(JSON.stringify({directory,models:manifest.models.length,rejected:manifest.rejected.length}));
