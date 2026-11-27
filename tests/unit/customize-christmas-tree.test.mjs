import assert from 'node:assert/strict';
import test from 'node:test';
import {existsSync} from 'node:fs';
import {validateParams} from '../../public/assets/js/customize/schema.js';
import {loadEngine} from '../../customizer/framework/engine.js';
import {trackLiveObjects} from '../support/manifold-live.mjs';
import {getGenerator} from '../../public/assets/js/customize/registry.js';
import {loadBuilder} from '../../customizer/generators/index.js';

test('Christmas tree is discoverable and loaded by the worker',()=>{
  assert.equal(getGenerator('christmas-tree')?.id,'christmas-tree');
  assert.equal(typeof loadBuilder['christmas-tree'],'function');
});

test('Christmas trees have a dedicated original geometry family',()=>{
  assert.ok(existsSync(new URL('../../public/assets/js/customize/generators/christmas-tree.js',import.meta.url)),'tree definition is missing');
});

test('tree endpoint sizes, maximum tiers and twist, and no-topper exports remain valid',async()=>{
  const {default:g}=await import('../../public/assets/js/customize/generators/christmas-tree.js');
  const {default:build}=await import('../../customizer/generators/christmas-tree/build.js');
  const wasm=await loadEngine();
  for(const style of ['layered','spiral','ribbed'])for(const size of [{height_mm:70,diameter_mm:45},{height_mm:180,diameter_mm:100}]) {
    const checked=validateParams(g,{style,...size,tiers:8,twist_degrees:180,topper:'none'});assert.ok(checked.ok);
    const result=await build(checked.value,{wasm});
    try {
      assert.equal(result.solids.length,2);
      let volume=0,momentX=0,momentY=0;
      for(const {solid}of result.solids){
        assert.ok(solid.boundingBox().max[2]<=size.height_mm+1e-5);
        const mesh=solid.getMesh();
        try{for(let i=0;i<mesh.triVerts.length;i+=3){
          const verts=[0,1,2].map(j=>{const k=mesh.triVerts[i+j]*mesh.numProp;return [mesh.vertProperties[k],mesh.vertProperties[k+1],mesh.vertProperties[k+2]];});
          const [a,b,c]=verts,v=(a[0]*(b[1]*c[2]-b[2]*c[1])+a[1]*(b[2]*c[0]-b[0]*c[2])+a[2]*(b[0]*c[1]-b[1]*c[0]))/6;
          volume+=v;momentX+=v*(a[0]+b[0]+c[0])/4;momentY+=v*(a[1]+b[1]+c[1])/4;
        }}finally{mesh.delete?.();}
      }
      assert.ok(Math.hypot(momentX/volume,momentY/volume)<size.diameter_mm/2-2,'center of mass projects inside the base');
    }finally{result.solids.forEach(s=>s.solid.delete());}
  }
});

test('tree dimensions include the topper and reject impossible LED envelopes',async()=>{
  const {default:g}=await import('../../public/assets/js/customize/generators/christmas-tree.js');
  const {treeDimensions}=await import('../../public/assets/js/customize/christmas-tree.js');
  const checked=validateParams(g,{});assert.ok(checked.ok);
  const d=treeDimensions(checked.value);
  assert.equal(d.height,120);assert.equal(d.radius,35);assert.equal(d.bodyHeight,108);
  assert.ok(validateParams(g,{lighting:'led'}).ok);
  assert.ok(validateParams(g,{lighting:'led',diameter_mm:45,light_diameter_mm:45}).fieldErrors.light_diameter_mm);
  assert.ok(validateParams(g,{lighting:'led',height_mm:70,light_height_mm:35,light_diameter_mm:45}).fieldErrors.light_height_mm);
});

test('all tree styles are connected, have distinct geometry, match total height and partition their colors',async()=>{
  const {default:g}=await import('../../public/assets/js/customize/generators/christmas-tree.js');
  const {default:build}=await import('../../customizer/generators/christmas-tree/build.js');
  const wasm=await loadEngine(),volumes=[];
  for(const style of ['layered','spiral','ribbed']) {
    const {value}=validateParams(g,{style}),result=await build(value,{wasm});
    try {
      assert.equal(result.solids.length,3);
      let volume=0,minZ=Infinity,maxZ=0;
      for(const {solid,name} of result.solids) {
        assert.equal(solid.status(),'NoError');assert.ok(solid.volume()>0);
        const components=solid.decompose();try{assert.equal(components.length,1,name);}finally{components.forEach(s=>s.delete());}
        const b=solid.boundingBox();minZ=Math.min(minZ,b.min[2]);maxZ=Math.max(maxZ,b.max[2]);volume+=solid.volume();
      }
      assert.ok(Math.abs(minZ)<1e-5);assert.ok(Math.abs(maxZ-120)<1e-4);
      for(let i=0;i<result.solids.length;i++)for(let j=i+1;j<result.solids.length;j++){
        const overlap=result.solids[i].solid.intersect(result.solids[j].solid);
        try{assert.ok(Math.abs(overlap.volume())<1e-4);}finally{overlap.delete();}
      }
      volumes.push(volume);
    }finally{result.solids.forEach(s=>s.solid.delete());}
  }
  assert.equal(new Set(volumes.map(Math.round)).size,3);
  assert.ok(volumes[1]<volumes[2]*0.6,'open spiral must not be a recolored closed taper');
});

test('LED tree preserves the selected cylindrical light envelope and releases temporary solids',async()=>{
  const {default:g}=await import('../../public/assets/js/customize/generators/christmas-tree.js');
  const {default:build}=await import('../../customizer/generators/christmas-tree/build.js');
  const wasm=await loadEngine(),guard=trackLiveObjects(wasm);
  try {
    const {value}=validateParams(g,{lighting:'led'}),result=await build(value,{wasm:guard.ctxWasm});
    assert.equal(guard.live.size,result.solids.length);
    const raw=wasm.Manifold.cylinder(19.99,19,19,48),envelope=raw.translate([0,0,0.001]);
    try{for(const {solid}of result.solids){const overlap=solid.intersect(envelope);try{assert.ok(Math.abs(overlap.volume())<1e-4);}finally{overlap.delete();}}}finally{raw.delete();envelope.delete();}
    result.solids.forEach(s=>s.solid.delete());assert.equal(guard.live.size,0);
  }finally{guard.restore();}
});
