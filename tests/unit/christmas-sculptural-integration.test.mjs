import assert from 'node:assert/strict';
import test from 'node:test';
import {getGenerator} from '../../public/assets/js/customize/registry.js';
import {validateParams} from '../../public/assets/js/customize/schema.js';
import {loadBuilder} from '../../customizer/generators/index.js';
import {loadEngine} from '../../customizer/framework/engine.js';
import {buildModel} from '../../customizer/framework/model.js';
import {countdownLayout} from '../../public/assets/js/customize/holiday-countdown.js';

const wasm=await loadEngine();
test('smallest valid continuous LED trees retain a real printable base',async()=>{
  const generator=getGenerator('christmas-tree'),{default:build}=await loadBuilder['christmas-tree']();
  assert.equal(validateParams(generator,{style:'layered',lighting:'led'}).ok,false,'stacking joints cannot occupy the LED envelope');
  for(const style of ['spiral','ribbed'])for(const diameter_mm of [45,50]){
    const checked=validateParams(generator,{style,diameter_mm,lighting:'led'});
    assert.ok(checked.ok,checked.errors.join('; '));
    const model=await buildModel({...generator,build},checked.value,{wasm});
    const base=model.parts.find(part=>part.name==='Base');
    assert.ok(base.mesh.triangles.length>0,`${style}/${diameter_mm}: empty base`);
    assert.equal(Math.min(...base.mesh.vertices.map(v=>v[2])),0);
  }
});

test('every countdown tile and marker can lift then move forward past the retained clips',async()=>{
  const generator=getGenerator('holiday-countdown'),{default:build}=await loadBuilder['holiday-countdown']();
  for(const style of ['tree','mantel'])for(const slot_clearance_mm of [.1,.4]){
    const params=validateParams(generator,{style,slot_clearance_mm,font:'block'}).value,l=countdownLayout(params);
    const built=build(params,{wasm}),owned=[];
    const keep=solid=>{owned.push(solid);return solid;};
    try{
      const body=l.parts.find(p=>p.type==='body');
      const board=keep(keep(wasm.Manifold.union(built.solids.filter(p=>['Countdown display','Display title','Plaque molding','Seasonal crest'].includes(p.name)).map(p=>p.solid))).translate([body.min[0]-body.box[0],body.min[1]-body.box[1],0]));
      const tile=l.parts.find(p=>p.type==='tile'&&p.day===1),marker=l.parts.find(p=>p.type==='marker');
      const seatedTile=keep(keep(wasm.Manifold.union(built.solids.filter(p=>['Day 1 tile','Day 1 number'].includes(p.name)).map(p=>p.solid))).translate([tile.min[0]-tile.box[0],tile.min[1]-tile.box[1],l.tileZ]));
      for(const [part,names,z]of [[tile,['Day 1 tile','Day 1 number'],l.tileZ],[marker,['Day marker'],l.markerZ]]){
        const raw=keep(wasm.Manifold.union(built.solids.filter(p=>names.includes(p.name)).map(p=>p.solid)));
        const local=keep(raw.translate([part.min[0]-part.box[0],part.min[1]-part.box[1],z]));
        for(const slot of l.slots){
          const obstacle=part.type==='marker'?keep(board.add(keep(seatedTile.translate([slot.x,slot.y,0])))):board;
          for(const [up,forward]of [...Array.from({length:13},(_,i)=>[i*.1,0]),...Array.from({length:13},(_,i)=>[1.2,i])]){
          const shifted=local.translate([slot.x,slot.y+up,forward]);
          const overlap=shifted.intersect(obstacle);
          try{assert.ok(Math.abs(overlap.volume())<1e-5,`${style}/${slot_clearance_mm} ${names[0]} day${slot.day} lift${up} forward${forward}: ${overlap.volume()}`);}
          finally{overlap.delete();shifted.delete();}
          }
        }
      }
    }finally{owned.reverse().forEach(s=>s.delete());built.solids.forEach(s=>s.solid.delete());}
  }
});
