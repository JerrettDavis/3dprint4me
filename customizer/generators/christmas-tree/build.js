import {treeDimensions,treePartsLayout} from '../../../public/assets/js/customize/christmas-tree.js';
import {star} from '../../framework/shapes.js';

// Tiers have matching D-shaped pegs and downward-open sockets. The only ceiling
// is the short socket bridge; no slicer supports are required inside the joint.
export default function build(p,{wasm,presentation=false}) {
  const {Manifold,CrossSection}=wasm,d=treeDimensions(p),layout=treePartsLayout(p),temps=[],solids=[];
  const t=o=>{if(!temps.includes(o))temps.push(o);return o;};
  const move=(o,x=0,y=0,z=0)=>t(o.translate([x,y,z]));
  const cube=(x,y,z)=>t(Manifold.cube([x,y,z],true));
  const cone=(height,r0,r1,z=0)=>move(t(Manifold.cylinder(height,r0,r1,64)),0,0,z);
  const union=items=>t(Manifold.union(items));
  const square=(w,h)=>t(CrossSection.square([w,h],true));
  const extrude=(cs,height,z=0)=>move(t(cs.extrude(height)),0,0,z);
  const add=(name,color,solid)=>{
    const part=layout.parts.find(item=>item.name===name);
    const placed=presentation&&p.model_kind!=='fit'
      ?move(t(solid.rotate(part.rotation)),...part.assembly)
      :move(t(solid.rotate(part.printRotation)),...part.print);
    solids.push({name,color,solid:placed.translate([0,0,0])});
  };
  const fluted=(radius,lobes,depth,phase=0)=>t(CrossSection.ofPolygons([Array.from({length:96},(_,i)=>{
    const angle=2*Math.PI*i/96,ripple=1-depth*(1-Math.cos(lobes*angle+phase))/2;
    return [radius*ripple*Math.cos(angle),radius*ripple*Math.sin(angle)];
  })]));
  const taper=(profile,height,z,scale,twist=0,steps=0)=>move(t(profile.extrude(height,steps,twist,[scale,scale])),0,0,z);
  const dShape=gap=>{
    const radius=2.5+gap,flat=1.8+gap;
    return t(t(CrossSection.circle(radius,48)).intersect(t(square(radius*2,radius*2).translate([flat-radius,0]))));
  };
  const peg=z=>move(t(dShape(0).extrude(3,0,0,[.9,.9])),0,0,z-.02);
  const socket=()=>extrude(dShape(p.joint_clearance_mm),3.35,-.1);
  const starSlot=(top)=>move(cube(2.5+2*p.joint_clearance_mm,2.4+2*p.joint_clearance_mm,2.6),0,0,top-1.2);
  const starOutline=()=>t(t(star(CrossSection,6,5,.5)).add(t(square(2.5,6.2).translate([0,-5]))));
  let success=false;
  try {
    if(layout.bounds.some(v=>v>216))throw new Error('The complete tree print layout is too large. Reduce the spread or use fewer tiers.');
    if(p.model_kind!=='fit'&&p.style==='layered'&&p.lighting==='led')throw new Error('The layered tree uses its center for pegs. Choose a continuous style for the LED recess.');
    if(p.model_kind!=='fit'&&p.style==='layered'&&d.tierHeight<7.35)throw new Error('These tiers are too short for the connections. Increase height or use fewer tiers.');
    if(p.model_kind!=='fit'&&p.style!=='layered'&&p.twist_degrees>d.maxTwist+1e-8)throw new Error('The folds are too steep to print without supports. Reduce twist or spread, or increase height.');
    if(p.model_kind!=='fit'&&p.lighting==='led'&&(d.lightOuterRadius>d.radius-.5||d.lightRoof>d.bodyHeight-6))throw new Error('The selected light does not fit. Increase the tree size or reduce the light envelope.');
    if(p.model_kind==='fit') {
      const pad=move(cube(16,16,3),0,0,1.5);
      add('Peg fit sample',p.base_color,union([pad,peg(3)]));
      const receiver=move(cube(16,16,8),0,0,4);
      add('Socket fit sample',p.body_color,t(t(receiver.subtract(socket())).subtract(starSlot(8))));
      const tab=t(square(10,10).add(t(square(2.5,4).translate([0,-5]))));
      add('Star tab fit sample',p.topper_color,extrude(tab,2.4));
    } else if(p.style==='layered') {
      const base=union([cone(d.baseHeight,d.radius,d.radius),peg(d.baseHeight)]);
      add('Base',p.base_color,base);
      for(let i=0;i<p.tiers;i++) {
        const part=layout.parts.find(item=>item.name===`Tier ${i+1}`),radius=part.radius;
        const height=d.tierHeight,bevel=Math.min(2,height*.3);
        const lower=fluted(radius*.96,8,.22,i*.3),profile=fluted(radius,8,.22,i*.3);
        // Carry the next bough on a broad shoulder instead of tapering every
        // tier to a tiny cone tip. The inset still leaves a readable branch lip.
        let tier=union([taper(lower,bevel,0,1/.96),taper(profile,height-bevel,bevel,part.shoulderRadius/radius)]);
        tier=t(tier.subtract(socket()));
        if(i<p.tiers-1)tier=union([tier,peg(height)]);
        else if(p.topper==='star')tier=t(tier.subtract(starSlot(height)));
        add(part.name,p.body_color,tier);
      }
      if(p.topper==='star')add('Star topper',p.topper_color,extrude(starOutline(),2.4));
    } else {
      // A full-width plinth supports the first flute layer at every angle.
      let base=cone(d.baseHeight,d.radius,d.radius);
      const height=d.bodyHeight-d.baseHeight;
      const profile=fluted(d.radius,p.style==='spiral'?5:10,p.style==='spiral'?.9:.16);
      const pieces=[cone(height,3,5,d.baseHeight),taper(profile,height,d.baseHeight,5/d.radius,p.twist_degrees,24)];
      if(p.lighting==='led') {
        pieces.push(cone(p.light_height_mm+2,d.lightOuterRadius,d.lightOuterRadius));
        pieces.push(cone(d.lightRadius,d.lightOuterRadius,2,p.light_height_mm+2));
      }
      let body=t(union(pieces).subtract(base));
      if(p.lighting==='led') {
        const cylinder=cone(p.light_height_mm+1,d.lightRadius,d.lightRadius,-1);
        const roof=cone(d.lightRadius,d.lightRadius,0,p.light_height_mm);
        const notch=move(cube(4,d.radius+2,3),0,-d.radius/2,.5);
        const opening=union([cylinder,roof,notch]);
        base=t(base.subtract(opening));body=t(body.subtract(opening));
      }
      if(p.topper==='star')body=t(body.subtract(starSlot(d.bodyHeight)));
      add('Base',p.base_color,base);add('Tree',p.body_color,body);
      if(p.topper==='star')add('Star topper',p.topper_color,extrude(starOutline(),2.4));
    }
    success=true;
    return {solids,title:p.model_kind==='fit'?'Tree connection fit sample':'Christmas tree',filenameBase:`christmas-tree-${p.model_kind==='fit'?'fit':p.style}`,
      warnings:[p.model_kind==='fit'?'Print all three sample pieces flat as exported. Check the D-shaped tier peg and star tab before the tree.':p.style==='layered'?`Print the base and all numbered tiers flat as exported. Fit the tiers from largest to smallest and align the flat on each peg.${p.topper==='star'?' Print and insert the separate star.':''}`:`Print the tree upright as exported.${p.topper==='star'?' Print the separate star flat and insert its tab after printing.':''}`,
        ...(p.model_kind==='fit'||p.style==='layered'?['The downward-open tier socket uses a short bridge. Inspect sliced layers and keep supports out of the joints. Start with the connection sample; physical fit and strength remain unverified.']:['Inspect the sliced layers and check the connection sample; physical fit and strength remain unverified.']),
        ...(p.model_kind!=='fit'&&p.lighting==='led'?['LED light is not included. The bottom-access recess includes 0.5 mm radial allowance and a sloping internal roof. Use a cool LED only, never a flame. Verify the actual light fit before use.']:[])]};
  } finally {if(!success)solids.forEach(s=>s.solid.delete());temps.reverse().forEach(o=>o.delete());}
}
