import assert from 'node:assert/strict';
import test from 'node:test';
import {loadEngine} from '../../customizer/framework/engine.js';
import {validateParams} from '../../public/assets/js/customize/schema.js';
import tree from '../../public/assets/js/customize/generators/christmas-tree.js';
import {treePartsLayout,treeDimensions} from '../../public/assets/js/customize/christmas-tree.js';
import build from '../../customizer/generators/christmas-tree/build.js';

test('layered bough shoulders carry the next tier without a pinched cone silhouette',async()=>{
  const wasm=await loadEngine();
  for(const settings of [{},{height_mm:70,diameter_mm:45,tiers:7},{height_mm:180,diameter_mm:100,tiers:3}]){
    const p=validateParams(tree,settings).value,layout=treePartsLayout(p),d=treeDimensions(p),model=build(p,{wasm});
    try{
      for(let i=1;i<p.tiers;i++){
        const placement=layout.parts.find(part=>part.name===`Tier ${i}`);
        const above=layout.parts.find(part=>part.name===`Tier ${i+1}`);
        const section=model.solids.find(part=>part.name===placement.name).solid.slice(d.tierHeight-.5);
        try{
          const radius=Math.max(...section.toPolygons().flat().map(([x,y])=>Math.hypot(x-placement.print[0],y-placement.print[1])));
          assert.ok(radius>=above.radius*.8,`tier ${i} pinches to ${radius} below a ${above.radius} mm bough`);
        }finally{section.delete();}
      }
    }finally{model.solids.forEach(part=>part.solid.delete());}
  }
});
import definition from '../../public/assets/js/customize/generators/winter-scene-kit.js';
import {sceneKitLayout} from '../../public/assets/js/customize/winter-scene-kit.js';
import buildScene from '../../customizer/generators/winter-scene-kit/build.js';

test('scene reindeer has swept tall antlers and one continuous backed body at both size limits',async()=>{
  const wasm=await loadEngine();
  for(const width_mm of [100,180]){
    const p=validateParams(definition,{scene:'reindeer-sleigh',width_mm}).value;
    const deer=sceneKitLayout(p).parts.find(part=>part.kind==='deer');
    assert.ok(deer.localBounds.max[1]>=width_mm*.59,'antler crown must extend above the pointed ears');
    const model=await buildScene(p,{wasm});
    try{
      for(const part of model.solids.filter(part=>part.name.startsWith('Reindeer'))){
        assert.equal(part.solid.status(),'NoError');assert.ok(part.solid.volume()>1);
        const components=part.solid.decompose();
        try{assert.equal(components.length,1,'body and nose each need a continuous printable footprint');}
        finally{components.forEach(component=>component.delete());}
      }
    }finally{model.solids.forEach(part=>part.solid.delete());}
  }
});
