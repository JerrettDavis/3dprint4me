import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import test from 'node:test';

test('render normals split hard corners but keep triangulated planes and curved strips smooth',()=>{
  const source = `
from scripts.product_mesh_shading import sharp_edges
# Two triangles in one plane share a smooth diagonal.
assert sharp_edges([[0,0,0],[1,0,0],[1,1,0],[0,1,0]], [[0,1,2],[0,2,3]]) == set()
# A right-angle fold must retain its hard edge.
assert sharp_edges([[0,0,0],[1,0,0],[0,1,0],[0,0,1]], [[0,1,2],[1,0,3]]) == {(0,1)}
# A gently curved strip remains smooth across its diagonal.
assert sharp_edges([[0,0,0],[1,0,0],[0,1,0],[1,1,.1]], [[0,1,2],[1,3,2]]) == set()
# Degenerate triangles cannot manufacture invalid normals.
assert sharp_edges([[0,0,0],[0,0,0],[1,0,0]], [[0,1,2]]) == set()
`;
  const result=spawnSync('python',['-c',source],{encoding:'utf8'});
  assert.equal(result.status,0,result.stderr||result.error?.message);
});
