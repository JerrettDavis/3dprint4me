import {spinnerMechanics} from '../../../public/assets/js/customize/holiday-spinner.js';
import {star,roundedRect} from '../../framework/shapes.js';

export default function build(p,{wasm}) {
  const {Manifold,CrossSection}=wasm,m=spinnerMechanics(p),temps=[],solids=[];
  const t=o=>{temps.push(o);return o;};
  const circle=r=>t(CrossSection.circle(r,96));
  const square=(w,h)=>t(CrossSection.square([w,h],true));
  const ellipse=(rx,ry,angle=0)=>t(t(t(CrossSection.circle(1,64)).scale([rx,ry])).rotate(angle));
  const bar=(a,b,w)=>{
    const length=Math.hypot(b[0]-a[0],b[1]-a[1]);
    const section=t(roundedRect(CrossSection,length+w,w,w/2-.001));
    return move(t(section.rotate(Math.atan2(b[1]-a[1],b[0]-a[0])*180/Math.PI)),(a[0]+b[0])/2,(a[1]+b[1])/2);
  };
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
    let frameOutline=null,centerOutline=null;
    const bodies=m.parts.map((part,index)=>{
      let outline;
      if(part.frame&&!m.coupon) {
        const core=circle(part.outer),deco=[];
        if(p.silhouette==='star')deco.push(t(star(CrossSection,p.size_mm/(2*Math.cos(Math.PI/10)),5,0.58)));
        else if(p.silhouette==='evergreen')for(const [w,y,top]of [[0.5,-0.25,0.25],[0.4,-0.02,0.4],[0.28,0.19,0.5]])deco.push(t(CrossSection.ofPolygons([[[-p.size_mm*w,p.size_mm*y],[p.size_mm*w,p.size_mm*y],[0,p.size_mm*top]]])));
        outline=union2([core,...deco]);
        if(p.attachment==='loop') {
          const top=p.silhouette==='star'?p.size_mm/(2*Math.cos(Math.PI/10)):p.size_mm/2;
          const loop=move(circle(4.5),0,top+1.5),bridge=move(square(4,6),0,top-2);
          outline=union2([outline,loop,bridge]);
          outline=t(outline.subtract(move(circle(2),0,top+1.5)));
        }
        outline=t(outline.subtract(circle(part.inner)));
        frameOutline=outline;
      }else if(part.center&&!m.coupon) {
        const r=part.outer,axis=m.couples.at(-1).axis;
        const axle=axis==='x'?square(2*r,2.2):square(2.2,2*r),decor=[];
        if(p.center==='star')decor.push(t(star(CrossSection,r,5,0.5)));
        else if(p.center==='snowflake') {
          decor.push(circle(2));
          // A true sixfold crystal shares one spoke with its bearing axle.
          // Its complete backed branches stay inside the existing motion sphere.
          const phase=axis==='x'?0:90,width=Math.max(2.2,r*.075),twig=Math.max(1.5,r*.06);
          for(let arm=0;arm<6;arm++) {
            const angle=phase+arm*60;
            decor.push(t(bar([0,0],[r,0],width).rotate(angle)));
            for(const distance of [.43,.66])for(const side of [-1,1]) {
              const start=[r*distance,0],end=[r*(distance+.15),side*r*.16];
              decor.push(t(bar(start,end,twig).rotate(angle)));
            }
          }
        }else {
          // A squat parcel, projecting lid and generous bow loops distinguish
          // a wrapped present from the former little bag/tag silhouette.
          decor.push(move(t(roundedRect(CrossSection,r*1.4,r*1.4,Math.min(1.5,r*.09))),0,-r*.18));
          decor.push(move(t(roundedRect(CrossSection,r*1.52,r*.16,Math.min(.8,r*.04))),0,r*.43));
          for(const side of [-1,1]) {
            const outside=ellipse(r*.31,r*.235,side*24);
            const inside=move(ellipse(Math.max(.5,r*.31-1.7),Math.max(.5,r*.235-1.7),side*24),0,r*.015);
            decor.push(move(t(outside.subtract(inside)),side*r*.22,r*.70));
          }
          decor.push(move(circle(Math.max(1.6,r*.12)),0,r*.53));
        }
        outline=t(union2([axle,...decor]).intersect(circle(r)));
        centerOutline=outline;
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
    if(!m.coupon) {
      // The continuous molded border follows the actual silhouette. It begins
      // within the frame so its top relief has a supported printable base.
      const inset1=t(frameOutline.offset(-0.45,'Round',2,48));
      const inset2=t(frameOutline.offset(-1.85,'Round',2,48));
      const border=t(frameOutline.subtract(inset2));
      const beadBorder=t(inset1.subtract(t(frameOutline.offset(-1.4,'Round',2,48))));
      const band=move(t(border.extrude(0.6)),0,0,m.depth-0.15);
      const crown=move(t(beadBorder.extrude(0.45)),0,0,m.depth+0.35);
      const beads=[];
      for(let i=0;i<10;i++) {
        const a=2*Math.PI*(i+0.5)/10,r=m.parts[0].outer-1.8;
        beads.push(move(t(t(Manifold.sphere(1,24)).scale([1.25,1.25,0.8])),r*Math.cos(a),r*Math.sin(a),m.depth+0.4));
      }
      const mask=t(frameOutline.extrude(m.depth+2));
      const domes=t(union3(beads).intersect(mask));
      bodies[0]=union3([bodies[0],band,crown,domes]);
      // Raised centers stay inside the same spherical motion envelope that
      // protects the bearing and all neighboring rings through full turns.
      const r=m.centerRadius;
      const emblem=p.center==='star'?t(star(CrossSection,r*0.58,5,0.5)):
        p.center==='snowflake'?circle(Math.max(1.2,r*0.18)):
          union2([move(square(r*.16,r*1.4),0,-r*.18),move(square(r*1.4,r*.15),0,-r*.15),move(square(r*1.48,r*.10),0,r*.43),move(circle(Math.max(1.6,r*.12)),0,r*.53)]);
      const face=t(emblem.intersect(centerOutline));
      const emboss=t(move(t(face.extrude(1.2)),0,0,m.depth-0.1).intersect(move(t(Manifold.sphere(r,96)),0,0,m.z)));
      if(!emboss.isEmpty())bodies[bodies.length-1]=union3([bodies.at(-1),emboss]);
    }
    for(const [i,body]of bodies.entries())solids.push({name:m.parts[i].name,color:i===0?p.frame_color:i===bodies.length-1?p.center_color:p.ring_color,solid:body.translate([0,0,0])});
    success=true;
    return {solids,title:m.coupon?'Holiday bearing fit sample':'Spinning holiday ornament',filenameBase:`holiday-spinner-${m.coupon?'bearing-fit':p.silhouette}`,
      warnings:[m.coupon?'Only the compact socket ring and matching captured axle disk are included.':'Nested rigid rings and center rotate on opposed captured ball axles. The alternating axes allow complete geometric rotations.',
        'Print flat as exported. The ball heads have flat bed contacts. Keep supports and brim out of the moving gaps; inspect short shaft bridges and socket roofs in your slicer.',
        'Start with the bearing sample. Physical fit, free movement and strength remain unverified; do not force a tight bearing.']};
  }finally{if(!success)solids.forEach(s=>s.solid.delete());temps.reverse().forEach(o=>o.delete());}
}
