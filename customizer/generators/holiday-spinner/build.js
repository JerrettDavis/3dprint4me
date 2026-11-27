import {spinnerMechanics} from '../../../public/assets/js/customize/holiday-spinner.js';
import {star,roundedRect} from '../../framework/shapes.js';

export default function build(p,{wasm}) {
  const {Manifold,CrossSection}=wasm,m=spinnerMechanics(p),temps=[],solids=[];
  const t=o=>{temps.push(o);return o;};
  const circle=r=>t(CrossSection.circle(r,96));
  const square=(w,h)=>t(CrossSection.square([w,h],true));
  const move=(o,x=0,y=0,z=0)=>t(o.translate([x,y,z]));
  const union2=items=>t(CrossSection.union(items));
  const union3=items=>t(Manifold.union(items));
  const bed=t(t(Manifold.cube([p.size_mm*3,p.size_mm*3,100],true)).translate([0,0,50]));
  const radial=(length,r,start,axis,sign)=>{
    const rotation=axis==='x'?[0,sign*90,0]:[-sign*90,0,0];
    return move(t(t(Manifold.cylinder(length,r,r,64)).rotate(rotation)),axis==='x'?sign*start:0,axis==='y'?sign*start:0,m.z);
  };
  const ball=(radius,radialPosition,axis,sign)=>move(t(Manifold.sphere(radius,64)),axis==='x'?sign*radialPosition:0,axis==='y'?sign*radialPosition:0,m.z);
  let success=false;
  try {
    if(!m.coupon&&m.centerRadius<(p.center==='star'?5.5:7))throw new Error('Increase the body size or reduce the number of moving rings.');
    const bodies=m.parts.map((part,index)=>{
      let outline;
      if(part.frame&&!m.coupon) {
        const core=circle(part.outer),deco=[];
        if(p.silhouette==='star')deco.push(t(star(CrossSection,p.size_mm/(2*Math.cos(Math.PI/10)),5,0.8)));
        else if(p.silhouette==='evergreen')for(const [w,y,top]of [[0.5,-0.25,0.25],[0.4,-0.02,0.4],[0.28,0.19,0.5]])deco.push(t(CrossSection.ofPolygons([[[-p.size_mm*w,p.size_mm*y],[p.size_mm*w,p.size_mm*y],[0,p.size_mm*top]]])));
        outline=union2([core,...deco]);
        if(p.attachment==='loop') {
          const top=p.silhouette==='star'?p.size_mm/(2*Math.cos(Math.PI/10)):p.size_mm/2;
          const loop=move(circle(4.5),0,top+1.5),bridge=move(square(4,6),0,top-2);
          outline=union2([outline,loop,bridge]);
          outline=t(outline.subtract(move(circle(2),0,top+1.5)));
        }
        outline=t(outline.subtract(circle(part.inner)));
      }else if(part.center&&!m.coupon) {
        const r=part.outer,axis=m.couples.at(-1).axis;
        const axle=axis==='x'?square(2*r,2.2):square(2.2,2*r),decor=[];
        if(p.center==='star')decor.push(t(star(CrossSection,r,5,0.5)));
        else if(p.center==='snowflake') {
          decor.push(circle(2));
          for(let arm=0;arm<6;arm++) {
            const bar=t(roundedRect(CrossSection,2.2,r*1.8,1.09));
            decor.push(t(bar.rotate(arm*60)));
          }
        }else {
          decor.push(move(square(r*1.3,r*1.1),0,-r*0.12));
          const outer=Math.max(2.1,r*0.23),inner=outer-1.6;
          for(const side of [-1,1])decor.push(move(t(circle(outer).subtract(circle(inner))),side*outer*0.8,r*0.5));
        }
        outline=t(union2([axle,...decor]).intersect(circle(r)));
      }else outline=part.inner>0?t(circle(part.outer).subtract(circle(part.inner))):circle(part.outer);
      let solid=t(outline.extrude(m.depth));
      // Moving bodies stay inside a sphere centered on the axle. Their radial
      // envelope therefore remains clear throughout a complete rotation.
      if(index>0)solid=t(solid.intersect(move(t(Manifold.sphere(part.outer,96)),0,0,m.z)));
      return solid;
    });
    for(const joint of m.couples)for(const sign of [-1,1]) {
      const start=joint.childRadius-0.8,length=joint.headCenter-start;
      const shaft=radial(length,m.neckRadius,start,joint.axis,sign);
      const head=t(ball(m.headRadius,joint.headCenter,joint.axis,sign).intersect(bed));
      bodies[joint.child]=union3([bodies[joint.child],shaft,head]);
      const socket=ball(m.cavityRadius,joint.headCenter,joint.axis,sign);
      const bore=radial(length+0.3,m.neckRadius+p.clearance_mm+0.03,start-0.1,joint.axis,sign);
      bodies[joint.parent]=t(bodies[joint.parent].subtract(union3([socket,bore])));
    }
    for(const [i,body]of bodies.entries())solids.push({name:m.parts[i].name,color:i===0?p.frame_color:i===bodies.length-1?p.center_color:p.ring_color,solid:body.translate([0,0,0])});
    success=true;
    return {solids,title:m.coupon?'Holiday bearing fit sample':'Spinning holiday ornament',filenameBase:`holiday-spinner-${m.coupon?'bearing-fit':p.silhouette}`,
      warnings:[m.coupon?'Only the compact socket ring and matching captured axle disk are included.':'Nested rigid rings and center rotate on opposed captured ball axles. The alternating axes allow complete geometric rotations.',
        'Print flat as exported. The ball heads have flat bed contacts. Keep supports and brim out of the moving gaps; inspect short shaft bridges and socket roofs in your slicer.',
        'Start with the bearing sample. Physical fit, free movement and strength remain unverified; do not force a tight bearing.']};
  }finally{if(!success)solids.forEach(s=>s.solid.delete());temps.reverse().forEach(o=>o.delete());}
}
