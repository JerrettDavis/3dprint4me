import {treeDimensions} from '../../../public/assets/js/customize/christmas-tree.js';
import {star} from '../../framework/shapes.js';

export default function build(p,{wasm}) {
  const {Manifold,CrossSection}=wasm,d=treeDimensions(p),temps=[],solids=[];
  const t=o=>{temps.push(o);return o;};
  const move=(o,x=0,y=0,z=0)=>t(o.translate([x,y,z]));
  const cone=(height,r0,r1,z=0)=>move(t(Manifold.cylinder(height,r0,r1,64)),0,0,z);
  const union=items=>t(Manifold.union(items));
  const capsule=(a,b,r)=>t(Manifold.hull([move(t(Manifold.sphere(r,12)),...a),move(t(Manifold.sphere(r,12)),...b)]));
  const add=(name,color,solid)=>solids.push({name,color,solid:solid.translate([0,0,0])});
  let success=false;
  try {
    if(p.lighting==='led'&&(d.lightOuterRadius>d.radius-0.5||d.lightRoof>d.bodyHeight-6))throw new Error('The selected light does not fit. Increase the tree size or reduce the light envelope.');
    let base=cone(d.baseHeight,d.radius,d.radius);
    const pieces=[cone(d.bodyHeight-d.baseHeight,3,1.8,d.baseHeight)];
    if(p.style==='layered') {
      const step=(d.bodyHeight-d.baseHeight)/p.tiers;
      for(let i=0;i<p.tiers;i++) {
        const z=d.baseHeight+i*step,height=Math.min(step*1.8,d.bodyHeight-z);
        pieces.push(cone(height,d.radius*(1-i/p.tiers*0.86),1.8,z));
      }
    } else {
      if(p.style==='ribbed')pieces.push(cone(d.bodyHeight-d.baseHeight,d.radius*0.82,1.8,d.baseHeight));
      const steps=32,r=d.ribRadius;
      for(let rib=0;rib<6;rib++) {
        let previous=null;
        for(let i=0;i<=steps;i++) {
          const u=i/steps,angle=rib*Math.PI/3+u*p.twist_degrees*Math.PI/180;
          const radius=(d.radius-r)*(1-u);
          const point=[radius*Math.cos(angle),radius*Math.sin(angle),d.baseHeight+(d.bodyHeight-d.baseHeight-r)*u];
          if(previous)pieces.push(capsule(previous,point,r));
          previous=point;
        }
      }
    }
    if(p.lighting==='led') {
      // A cylindrical usable envelope followed by a 45-degree inward roof.
      // The outer housing leaves >=2 mm material and connects to the tree spine.
      pieces.push(cone(p.light_height_mm+2,d.lightOuterRadius,d.lightOuterRadius));
      pieces.push(cone(d.lightRadius,d.lightOuterRadius,2,p.light_height_mm+2));
    }
    let body=t(union(pieces).subtract(base));
    if(p.lighting==='led') {
      const cylinder=cone(p.light_height_mm+1,d.lightRadius,d.lightRadius,-1);
      const roof=cone(d.lightRadius,d.lightRadius,0,p.light_height_mm);
      const notch=move(t(Manifold.cube([4,d.radius+2,3],true)),0,-d.radius/2,0.5);
      const opening=union([cylinder,roof,notch]);
      base=t(base.subtract(opening));body=t(body.subtract(opening));
    }
    add('Base',p.base_color,base);add('Tree',p.body_color,body);
    if(p.topper==='star') {
      const outline=t(star(CrossSection,6,5,0.5));
      const decoration=move(t(t(outline.extrude(2.4)).rotate([90,0,0])),0,1.2,d.height-6);
      const stem=cone(6,1.8,1.8,d.bodyHeight-1);
      const topper=t(union([decoration,stem]).subtract(body));
      add('Joined star',p.topper_color,topper);
    }
    success=true;
    return {solids,title:'Christmas tree',filenameBase:`christmas-tree-${p.style}`,
      warnings:['Print upright as exported. This is ordinary geometry, not a vase-mode slicer input. Inspect bridges, overhangs and thin star tips in your slicer; supports may be needed.',
        ...(p.lighting==='led'?['LED light is not included. The bottom-access recess includes 0.5 mm radial allowance and a sloping internal roof. Use a cool LED only, never a flame. Verify the actual light fit before use.']:[]),
        'Strength, light fit and stability require physical test prints.']};
  } finally {if(!success)solids.forEach(s=>s.solid.delete());temps.reverse().forEach(o=>o.delete());}
}
