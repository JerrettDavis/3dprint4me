import assert from 'node:assert/strict';
import test from 'node:test';
import {loadEngine} from '../../customizer/framework/engine.js';
import {validateParams} from '../../public/assets/js/customize/schema.js';
import pumpkin from '../../public/assets/js/customize/generators/pumpkin.js';
import skull from '../../public/assets/js/customize/generators/skull-keychain.js';
import build from '../../customizer/generators/pumpkin/build.js';
import {headHeight,grinHeight} from '../../customizer/generators/skeleton/head.js';
import buildSkull from '../../customizer/generators/skull-keychain/build.js';
const wasm=await loadEngine();
const clean=r=>r.solids.forEach(x=>x.solid.delete());
const params=(g,o={})=>{const p=validateParams(g,o);assert.ok(p.ok,JSON.stringify(p.fieldErrors));return p.value;};
const minus=(a,b)=>a.map((x,i)=>x-b[i]);
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const dot=(a,b)=>a.reduce((n,x,i)=>n+x*b[i],0);

test('colored pumpkin facial surfaces are exposed without coincident orange exterior skin',async()=>{
 const result=await build(params(pumpkin,{body_source:'parametric',topper:'none'}),{wasm});
 try{
  const body=result.solids.find(s=>s.name==='Pumpkin').solid;
  const dir=[Math.cos(-65*Math.PI/180)*Math.cos(22*Math.PI/180),Math.sin(-65*Math.PI/180)*Math.cos(22*Math.PI/180),Math.sin(22*Math.PI/180)];
  for(const name of ['Face','Cheeks']){
   const feature=result.solids.find(s=>s.name===name).solid,mesh=feature.getMesh();let sampled=0,occluded=0;
   try{for(let i=0;i<mesh.triVerts.length;i+=3){
    const v=[0,1,2].map(j=>{const n=mesh.triVerts[i+j]*mesh.numProp;return Array.from(mesh.vertProperties.slice(n,n+3));});
    const normal=cross(minus(v[1],v[0]),minus(v[2],v[0])),area=Math.hypot(...normal)/2;
    if(area<1e-8||normal[1]/Math.hypot(...normal)>-.3)continue;
    const c=[0,1,2].map(k=>(v[0][k]+v[1][k]+v[2][k])/3);
    const origin=c.map((x,k)=>x+dir[k]*.1),end=c.map((x,k)=>x-dir[k]*.1);
    const first=feature.rayCast(origin,end)[0];
    if(!first||Math.abs(first.distance-.5)>.0005)continue;
    const hit=body.rayCast(origin,end).find(h=>Math.abs(h.distance-.5)<.0005);
    sampled+=area;if(hit)occluded+=area;
   }}finally{mesh.delete?.();}
   assert.ok(sampled>1,`${name} must sample substantial exterior area`);
   assert.ok(occluded/sampled<.01,`${name}: ${occluded.toFixed(3)} of ${sampled.toFixed(3)} mm² has a coincident orange surface`);
  }
 }finally{clean(result);}
});

test('witch crown has a smooth front surface instead of a narrow protruding seam',async()=>{
 const result=await build(params(pumpkin),{wasm,presentation:true});
 try{
  const hat=result.solids.find(s=>s.name==='Hat · witch').solid;
  const front=x=>hat.rayCast([x,-20,45],[x,0,45])[0].position[1];
  const a=front(-2.75),b=front(-2.5),c=front(-2.25);
  assert.ok(Math.abs(a-2*b+c)<.25,`crown has abrupt seam: ${a}, ${b}, ${c}`);
 }finally{clean(result);}
});

test('tooth strip blends continuously into the skull at both edges',()=>{
 const o=params(skull);
 for(const x of [0,.1,.25,.35]){
  const top=grinHeight(x,o);
  for(const edge of [top,top-.075]){
   const jump=Math.abs(headHeight(x,edge-1e-6,o)-headHeight(x,edge+1e-6,o));
   assert.ok(jump<.001,`mouth discontinuity ${jump} at x=${x} y=${edge}`);
  }
 }
});


test('witch buckle partition has no zero-volume leftover sheets',async()=>{
 const result=await build(params(pumpkin),{wasm,presentation:true});
 try{
  const hat=result.solids.find(s=>s.name==='Hat · witch').solid;
  const components=hat.decompose();
  try {assert.ok(components.every(c=>Math.abs(c.volume())>1e-8),`hat has ${components.filter(c=>Math.abs(c.volume())<=1e-8).length} non-printable sheets`);}
  finally{components.forEach(c=>c.delete());}
 }finally{clean(result);}
});


test('skull has a dark curved grin surrounding distinct backed white tooth crowns',async()=>{
 const p=params(skull),result=await buildSkull(p,{wasm});
 try {
  const face=result.solids.find(s=>s.name==='Face inlays').solid;
  let dark=0;
  for(let i=0;i<180;i++){
   const x=(-.42+i*.84/179)*p.head_width_mm;
   const y=(grinHeight(x/p.head_width_mm,p)-.0375)*p.head_height_mm;
   if(face.rayCast([x,y,p.head_depth_mm+1],[x,y,0]).length)dark++;
  }
  assert.ok(dark>20&&dark<160,`dark grin must surround separate teeth; ${dark}/180 dark samples`);
 }finally{clean(result);}
});

test('central skull nose depression is continuous at its boundary',()=>{
 const o=params(skull),y=-.18,width=.016*(-.135-y)/.082;
 const jump=Math.abs(headHeight(width-1e-6,y,o)-headHeight(width+1e-6,y,o));
 assert.ok(jump<.001,`central nasal edge has a discontinuity of ${jump}`);
});

test('skull inlays have no coincident ivory outer skin across socket interiors',async()=>{
 const p=params(skull),result=await buildSkull(p,{wasm});
 try{
  const body=result.solids.find(s=>s.name==='Skull').solid,feature=result.solids.find(s=>s.name==='Face inlays').solid,mesh=feature.getMesh();let area=0,overlap=0;
  try{for(let i=0;i<mesh.triVerts.length;i+=3){
   const v=[0,1,2].map(j=>{const n=mesh.triVerts[i+j]*mesh.numProp;return Array.from(mesh.vertProperties.slice(n,n+3));});
   const normal=cross(minus(v[1],v[0]),minus(v[2],v[0])),a=Math.hypot(...normal)/2;
   if(a<1e-8||normal[2]/Math.hypot(...normal)<.6)continue;
   const c=[0,1,2].map(k=>(v[0][k]+v[1][k]+v[2][k])/3);
   if(Math.abs(c[0])<p.head_width_mm*.07||c[1]<-p.head_height_mm*.12)continue;
   const origin=[c[0],c[1],c[2]+.1],end=[c[0],c[1],c[2]-.1],first=feature.rayCast(origin,end)[0];
   if(!first||Math.abs(first.distance-.5)>.0005)continue;
   area+=a;if(body.rayCast(origin,end).some(h=>Math.abs(h.distance-.5)<.0005))overlap+=a;
  }}finally{mesh.delete?.();}
  assert.ok(area>5,`only ${area} square mm of socket sampled`);
  assert.ok(overlap/area<.01,`${overlap}/${area} square mm of eye surface has coincident ivory skin`);
 }finally{clean(result);}
});


test('skull grin tapers toward its corners rather than ending as a squared strip',async()=>{
 const p=params(skull),result=await buildSkull(p,{wasm});
 try {
  const face=result.solids.find(s=>s.name==='Face inlays').solid;
  const span=x=>{let hits=0;for(let i=0;i<81;i++){
   const y=(grinHeight(x,p)-.10+i*.11/80)*p.head_height_mm;
   if(face.rayCast([x*p.head_width_mm,y,p.head_depth_mm+1],[x*p.head_width_mm,y,0]).length)hits++;
  }return hits;};
  const center=span(0),corner=span(.42);
  assert.ok(corner<center*.75,`grin ends too abruptly: center ${center}, corner ${corner}`);
 }finally{clean(result);}
});
