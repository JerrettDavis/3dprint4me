import assert from 'node:assert/strict';
import test from 'node:test';
import {productRenderPose} from '../../scripts/product-render-poses.mjs';

const part=(name,vertices)=>({name,color:'#123456',mesh:{vertices,triangles:[[0,1,2]]}});
const distances=vertices=>vertices.slice(1).map(v=>Math.hypot(...v.map((x,i)=>x-vertices[0][i])));

test('rear inspection turns every original part rigidly and seats its back on the ground',()=>{
  const parts=[part('Body',[[0,0,0],[3,0,4],[0,5,4]]),part('Mark',[[1,1,-.5],[2,1,-.5],[1,2,0]])];
  const posed=productRenderPose(parts,'back');
  assert.equal(Math.min(...posed.flatMap(p=>p.mesh.vertices.map(v=>v[2]))),0);
  for(let i=0;i<parts.length;i++){
    assert.deepEqual(distances(posed[i].mesh.vertices),distances(parts[i].mesh.vertices));
    assert.equal(posed[i].color,parts[i].color);assert.deepEqual(posed[i].mesh.triangles,parts[i].mesh.triangles);
  }
  assert.equal(posed[0].mesh.vertices[2][1],5,'rear inspection preserves the top-to-bottom text direction');
  assert.deepEqual(parts[0].mesh.vertices[1],[3,0,4],'inspection must not mutate source model');
});

test('card-cradle inspection moves the complete original lid assembly beside the untouched open box',()=>{
  const parts=[part('Box body',[[-10,-10,0],[10,10,20],[0,0,2]]),
    part('Lid',[[-11,-11,16],[11,11,22],[0,0,22]]),part('Gift bow',[[-3,-3,22],[3,3,26],[0,0,28]])];
  const posed=productRenderPose(parts,'open-box');
  assert.equal(posed[0],parts[0]);
  for(let i=1;i<parts.length;i++)assert.deepEqual(distances(posed[i].mesh.vertices),distances(parts[i].mesh.vertices));
  const shift=parts.slice(1).map((p,i)=>posed[i+1].mesh.vertices[0].map((x,j)=>x-p.mesh.vertices[0][j]));
  assert.deepEqual(shift[0],shift[1],'bow and lid must receive the same rigid placement');
  assert.equal(Math.min(...posed.slice(1).flatMap(p=>p.mesh.vertices.map(v=>v[2]))),0);
  assert.ok(Math.min(...posed[1].mesh.vertices.map(v=>v[0]))>10);
});
