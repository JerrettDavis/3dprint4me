import assert from 'node:assert/strict';
import test from 'node:test';
import qrcode from 'qrcode-generator';
import {trackLiveObjects} from '../support/manifold-live.mjs';
import {loadEngine} from '../../customizer/framework/engine.js';
import {validateParams} from '../../public/assets/js/customize/schema.js';
import {wifiPayload} from '../../public/assets/js/customize/wifi.js';
import route from '../../public/assets/js/customize/generators/route-shield.js';
import wifi from '../../public/assets/js/customize/generators/wifi-tag.js';
import countdown from '../../public/assets/js/customize/generators/holiday-countdown.js';
import routeBuild from '../../customizer/generators/route-shield/build.js';
import wifiBuild,{FORMAT} from '../../customizer/generators/wifi-tag/build.js';
import countdownBuild from '../../customizer/generators/holiday-countdown/build.js';
const wasm=await loadEngine();
const checked=(g,p)=>{const r=validateParams(g,p);assert.ok(r.ok,r.errors.join('; '));return r.value;};
const free=model=>model.solids.forEach(p=>p.solid.delete());

test('named road designs select distinct accurate shield profiles without changing legacy defaults',async()=>{
 assert.equal(checked(route,{}).shape,'legacy');
 const wanted={'route-66':'us-route','us-101':'us-route','i-95':'interstate'};
 for(const [id,shape]of Object.entries(wanted)){
  const p=checked(route,route.designs.find(d=>d.id===id).params);
  assert.equal(p.shape,shape,id);
  if(shape==='us-route'){assert.equal(p.upper_color,'#ffffff');assert.equal(p.lower_color,'#ffffff');assert.equal(p.text_color,'#171717');}
  const model=await routeBuild({...p,font:'block'},{wasm});
  try{
   for(const part of model.solids){assert.equal(part.solid.status(),'NoError');assert.ok(part.solid.volume()>0,part.name);}
   const body=model.solids.find(p=>p.name==='Shield body').solid;
   // A real shield tapers to a point. The legacy rectangular maker-mark stem
   // cannot occupy a broad horizontal band at its lowest edge.
   const b=body.boundingBox(),slice=body.slice(p.base_thickness_mm/2);
   const bottomRaw=wasm.CrossSection.square([p.width_mm,p.height_mm*.035],true);
   const bottom=bottomRaw.translate([0,b.min[1]+p.height_mm*.0175]);bottomRaw.delete();
   const tip=slice.intersect(bottom);
   try{assert.ok(tip.area()<p.width_mm*p.height_mm*.006,id+' has a broad bottom stem');}
   finally{slice.delete();bottom.delete();tip.delete();}
   if(shape==='us-route')assert.ok(model.solids.some(s=>s.name==='Route border'),'black outline is real material');
  }finally{free(model);}
 }
});

test('Wi-Fi codes reserve four clear modules from tag edges, labels and decorative frames',async()=>{
 for(const format of ['placard','card','keychain'])for(const qr_frame of ['none','square','rounded']){
  const p=checked(wifi,{format,ssid:'Guest',security:'nopass',qr_frame,title_divider:true,network_divider:true});
  const model=await wifiBuild(p,{wasm});
  try{
   const qr=model.solids.find(s=>s.name==='QR code inlay').solid;
   const b=qr.boundingBox(),q=qrcode(0,'M');q.addData(wifiPayload(p));q.make();
   const module=(b.max[0]-b.min[0]-.01)/q.getModuleCount(),margin=4*module-.02;
   const [w,h]=FORMAT[format];
   assert.ok(b.min[0]+w/2>=margin,format+' left quiet zone');
   assert.ok(w/2-b.max[0]>=margin,format+' right quiet zone');
   assert.ok(b.min[1]+h/2>=margin,format+' bottom quiet zone');
   assert.ok(h/2-b.max[1]>=margin,format+' top quiet zone');
   const rawQuiet=wasm.Manifold.cube([b.max[0]-b.min[0]+2*margin,b.max[1]-b.min[1]+2*margin,p.thickness_mm+3]);
   const quiet=rawQuiet.translate([b.min[0]-margin,b.min[1]-margin,0]);rawQuiet.delete();
   try{for(const part of model.solids.filter(s=>!/Tag body|QR code/.test(s.name))){const hit=quiet.intersect(part.solid);try{assert.ok(hit.volume()<.001,format+' '+part.name+' enters four-module quiet zone');}finally{hit.delete();}}}
   finally{quiet.delete();}
  }finally{free(model);}
 }
});

test('mantel countdown has a backed perimeter molding that keeps every tile release path clear',async()=>{
 for(const style of ['mantel','tree']){
  const p=checked(countdown,{style,font:'block'}),model=countdownBuild(p,{wasm,presentation:true});
  try{
   const trim=model.solids.find(s=>s.name==='Mantel perimeter molding');
   if(style==='tree'){assert.equal(trim,undefined);continue;}
   assert.ok(trim,'mantel perimeter is unfinished');
   assert.equal(trim.solid.status(),'NoError');
   assert.ok(trim.solid.volume()>100);
   for(const part of model.solids.filter(s=>/^Day \d+ tile$/.test(s.name)||s.name==='Day marker')){
    // Presentation maps a 1.2 mm tile lift to +Z; draw forward follows -Y.
    const lifted=part.solid.translate([0,0,1.2]);
    const overlap=trim.solid.intersect(lifted);
    try{assert.ok(overlap.volume()<.001,part.name+' cannot clear frame');}finally{lifted.delete();overlap.delete();}
   }
  }finally{free(model);}
 }
});


test('new shield profiles retain disjoint material volumes, signed relief and allocation cleanup',async()=>{
 for(const shape of ['interstate','us-route'])for(const [field_height_mm,text_height_mm]of [[.6,1.2],[1.2,-.6],[-.8,.6],[-1.2,-.6]]){
  const p=checked(route,{shape,font:'block',top_text:'ROUTE',lower_text:'66',back_text:'TRAVEL',width_mm:80,height_mm:80,base_thickness_mm:6,field_height_mm,text_height_mm});
  const guard=trackLiveObjects(wasm);
  try{
   const model=await routeBuild(p,{wasm:guard.ctxWasm});
   try{
    for(let i=0;i<model.solids.length;i++)for(let j=i+1;j<model.solids.length;j++){
     const hit=model.solids[i].solid.intersect(model.solids[j].solid);
     try{assert.ok(hit.volume()<.001,shape+' '+model.solids[i].name+' overlaps '+model.solids[j].name);}finally{hit.delete();}
    }
    assert.equal(guard.live.size,model.solids.length);
   }finally{free(model);}
   assert.equal(guard.live.size,0);
  }finally{guard.restore();}
 }
});
