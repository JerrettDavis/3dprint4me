import assert from 'node:assert/strict';
import test from 'node:test';
import {existsSync} from 'node:fs';
import {validateParams} from '../../public/assets/js/customize/schema.js';
import {loadEngine} from '../../customizer/framework/engine.js';
import {trackLiveObjects} from '../support/manifold-live.mjs';
import {jointSpec} from '../../customizer/generators/skeleton/geometry.js';
import {getGenerator} from '../../public/assets/js/customize/registry.js';
import {loadBuilder} from '../../customizer/generators/index.js';

test('holiday flexi is discoverable and has a worker builder',()=>{
  assert.equal(getGenerator('holiday-flexi')?.id,'holiday-flexi');
  assert.equal(typeof loadBuilder['holiday-flexi'],'function');
});

test('holiday flexi friends have a dedicated generator',()=>{
  assert.ok(existsSync(new URL('../../public/assets/js/customize/generators/holiday-flexi.js',import.meta.url)),'holiday flexi definition is missing');
});

// Independent Gauss linking integral on the known circular joint centerlines.
function linkingNumber(radius,distance) {
  const n=192,paths=[1,-1].map(sign=>Array.from({length:n},(_,i)=>{
    const a=i*2*Math.PI/n,x=radius*Math.cos(a);
    return [x/Math.sqrt(2),radius*Math.sin(a)+(sign===-1?distance:0),-sign*x/Math.sqrt(2)];
  }));
  let sum=0;
  for(let i=0;i<n;i++)for(let j=0;j<n;j++){
    const a=paths[0][i],b=paths[0][(i+1)%n],c=paths[1][j],d=paths[1][(j+1)%n];
    const u=b.map((v,k)=>v-a[k]),v=d.map((x,k)=>x-c[k]),r=a.map((x,k)=>(x+b[k]-c[k]-d[k])/2);
    const cross=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];
    sum+=cross.reduce((s,x,k)=>s+x*r[k],0)/Math.hypot(...r)**3;
  }
  return sum/(4*Math.PI);
}

test('flexi joint centerlines are topologically captured across the clearance range',async()=>{
  const {default:g}=await import('../../public/assets/js/customize/generators/holiday-flexi.js');
  const {flexiLayout}=await import('../../public/assets/js/customize/holiday-flexi.js');
  for(const clearance_mm of [0.25,0.35,0.5]) {
    const {value}=validateParams(g,{clearance_mm}),l=flexiLayout(value),spec=jointSpec(l.jointOptions);
    assert.ok(Math.abs(Math.abs(linkingNumber(spec.radius-1,spec.distance))-1)<0.003);
    assert.ok(spec.z-(spec.radius-1)/Math.sqrt(2)>0,'bed trim preserves each closed centerline');
  }
});

test('flexi hanger, five-segment endpoint and matching coupon release all temporaries',async()=>{
  const {default:g}=await import('../../public/assets/js/customize/generators/holiday-flexi.js');
  const {default:build}=await import('../../customizer/generators/holiday-flexi/build.js');
  const wasm=await loadEngine(),guard=trackLiveObjects(wasm);
  try{
    for(const overrides of [{attachment:'loop'},{length_mm:140,body_segments:5},{model_kind:'fit',clearance_mm:0.25}]) {
      const checked=validateParams(g,overrides);assert.ok(checked.ok);
      const result=build(checked.value,{wasm:guard.ctxWasm});
      assert.equal(guard.live.size,result.solids.length);
      if(overrides.model_kind==='fit'){assert.equal(result.solids.length,2);assert.match(result.filenameBase,/fit/);}
      result.solids.forEach(s=>s.solid.delete());assert.equal(guard.live.size,0);
    }
    assert.throws(()=>build({...validateParams(g,{}).value,length_mm:80,body_segments:5},{wasm:guard.ctxWasm}),/fewer torso segments/);
    assert.equal(guard.live.size,0);
  }finally{guard.restore();}
});

test('flexi size/segment combinations preserve minimum body sections and fixed fit mechanics',async()=>{
  const {default:g}=await import('../../public/assets/js/customize/generators/holiday-flexi.js');
  const {flexiLayout}=await import('../../public/assets/js/customize/holiday-flexi.js');
  for(const overrides of [{},{length_mm:80,body_segments:2},{length_mm:140,body_segments:5,attachment:'loop'}]) {
    const checked=validateParams(g,overrides);assert.ok(checked.ok,checked.errors.join('; '));
    const l=flexiLayout(checked.value);
    assert.equal(l.segments.length,checked.value.body_segments);
    assert.ok(l.coreWidth>=6.5);
    assert.equal(l.jointOptions.joint_wall_mm,2);
    assert.equal(l.jointOptions.joint_clearance_mm,checked.value.clearance_mm);
  }
  assert.ok(validateParams(g,{length_mm:80,body_segments:5}).fieldErrors.body_segments);
});

test('flexi characters contain separate captured segments with selected clearances and exact length',async()=>{
  const {default:g}=await import('../../public/assets/js/customize/generators/holiday-flexi.js');
  const {default:build}=await import('../../customizer/generators/holiday-flexi/build.js');
  const wasm=await loadEngine();
  for(const character of ['reindeer','snowman','gingerbread'])for(const clearance_mm of [0.25,0.5]) {
    const {value}=validateParams(g,{character,clearance_mm}),result=await build(value,{wasm});
    const groups=[];
    try{
      for(let i=1;i<=3;i++) {
        const solid=wasm.Manifold.union(result.solids.filter(p=>p.name.startsWith(`Segment ${i} `)).map(p=>p.solid));groups.push(solid);
        const components=solid.decompose();try{
          // Signed negative components are voids, not detached physical parts.
          // Bound numerical reunion cavities separately so real voids still fail.
          assert.equal(components.filter(s=>s.volume()>1e-6).length,1,`${character} segment ${i}`);
          assert.ok(components.reduce((sum,s)=>sum+Math.max(0,-s.volume()),0)<=1e-4,`${character} segment ${i}: unexpected enclosed cavity`);
        }finally{components.forEach(s=>s.delete());}
      }
      const minX=Math.min(...groups.map(s=>s.boundingBox().min[0])),maxX=Math.max(...groups.map(s=>s.boundingBox().max[0]));
      assert.ok(Math.abs(maxX-minX-100)<1e-4,`${character} has wrong length`);
      for(let i=0;i<groups.length;i++)for(let j=i+1;j<groups.length;j++)assert.ok(groups[i].minGap(groups[j],clearance_mm)>=clearance_mm-1e-4,`${character} joints/decoration collide`);
    }finally{[...groups,...result.solids.map(s=>s.solid)].forEach(s=>s.delete());}
  }
});
