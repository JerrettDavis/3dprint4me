import {flexiLayout} from '../../../public/assets/js/customize/holiday-flexi.js';
import {jointPair,jointSpec,capsule} from '../skeleton/geometry.js';

export default function build(p,{wasm}) {
  const {Manifold,CrossSection}=wasm,l=flexiLayout(p),temps=[],solids=[];
  const t=o=>{temps.push(o);return o;},s={wasm,t};
  const ellipse=(x,y,rx,ry)=>t(t(t(CrossSection.circle(1,64)).scale([rx,ry])).translate([x,y]));
  const rect=(x,y,w,h)=>t(t(CrossSection.square([w,h],true)).translate([x,y]));
  const beam=(a,b,w)=>capsule(s,a,b,w);
  const union2=items=>t(CrossSection.union(items));
  const union3=items=>t(Manifold.union(items));
  const prism=(cs,h,z=0)=>t(t(cs.extrude(h)).translate([0,0,z]));
  const add=(name,color,solid)=>{if(!solid.isEmpty())solids.push({name,color,solid:solid.translate([0,0,0])});};
  let success=false;
  try {
    if(l.coreWidth<6.5)throw new Error('Use fewer torso segments or increase the character length.');
    const spec=jointSpec(l.jointOptions);
    if(Math.abs(spec.radius-l.radius)>1e-8)throw new Error('The joint layout is unavailable. Please try again.');
    const joints=l.joints.map(j=>jointPair(s,l.jointOptions,j.a,[1,0]));
    for(const [i,seg]of l.segments.entries()) {
      const L=p.length_mm,cx=(seg.start+seg.end)/2,last=i===l.segments.length-1;
      const outline=[ellipse(cx,0,l.coreWidth/2,l.coupon?5:L*0.08)],face=[],accent=[];
      if(!l.coupon) {
        if(p.character==='reindeer'||p.character==='gingerbread') {
          if(i===0||last)for(const side of [-1,1]) {
            outline.push(beam([cx,0],[cx,side*L*0.2],p.character==='reindeer'?3.2:5));
            outline.push(ellipse(cx,side*L*0.2,Math.min(l.coreWidth*0.4,4),3));
          }
        }else if(i===Math.floor(l.segments.length/2))for(const side of [-1,1])outline.push(beam([cx,0],[cx,side*L*0.24],2.8));
        accent.push(ellipse(cx,0,1.4,1.4));
        if(i===0&&p.attachment==='loop')outline.push(t(ellipse(4,0,4,4).subtract(ellipse(4,0,1.8,1.8))));
        if(last) {
          const hy=p.character==='reindeer'?L*0.12:0;
          outline.push(beam([seg.end-L*0.02,0],[L*0.86,hy],L*0.075));
          outline.push(ellipse(L*0.88,hy,L*0.12,p.character==='reindeer'?L*0.085:L*0.12));
          face.push(ellipse(L*0.85,hy+L*0.03,1.4,1.4),ellipse(L*0.91,hy+L*0.03,1.4,1.4));
          face.push(rect(L*0.88,hy-L*0.04,L*0.06,1.6));
          if(p.character==='reindeer') {
            outline.push(beam([L*0.85,L*0.18],[L*0.84,L*0.31],2.2),beam([L*0.845,L*0.27],[L*0.8,L*0.29],2.2),beam([L*0.9,L*0.18],[L*0.92,L*0.33],2.2),beam([L*0.915,L*0.29],[L*0.96,L*0.3],2.2));
            accent.push(ellipse(L*0.97,hy,1.5,1.5));
          }else if(p.character==='snowman') {
            const brim=rect(L*0.88,L*0.09,L*0.22,L*0.025),hat=rect(L*0.88,L*0.15,L*0.14,L*0.12);
            outline.push(brim,hat);accent.push(brim,hat);
          }
        }
      }
      const silhouette=union2(outline),structural=[prism(silhouette,l.depth)];
      if(i>0) {
        structural.push(joints[i-1].distal);
        const b=l.joints[i-1].a[0]+l.centerRadius;
        structural.push(prism(beam([b+l.centerRadius,0],[seg.start+0.2,0],2.2),l.beamDepth));
      }
      if(!last) {
        structural.push(joints[i].proximal);
        const a=l.joints[i].a[0];
        structural.push(prism(beam([seg.end-0.2,0],[a-l.centerRadius,0],2.2),l.beamDepth));
      }
      let body=union3(structural);
      const ink=face.length?t(union2(face).intersect(silhouette)):null;
      let decor=accent.length?t(union2(accent).intersect(silhouette)):null;
      if(ink&&decor)decor=t(decor.subtract(ink));
      if(ink&&!ink.isEmpty()){const solid=prism(ink,0.6,l.depth-0.6);body=t(body.subtract(solid));add(`Segment ${i+1} face`,p.face_color,solid);}
      if(decor&&!decor.isEmpty()){const solid=prism(decor,0.6,l.depth-0.6);body=t(body.subtract(solid));add(`Segment ${i+1} details`,p.accent_color,solid);}
      add(`Segment ${i+1} body`,p.body_color,body);
    }
    success=true;
    return {solids,title:l.coupon?'Holiday joint fit sample':'Holiday flexi friend',filenameBase:`holiday-flexi-${l.coupon?'joint-fit':p.character}`,
      warnings:[l.coupon?'Only the two-link fit sample is included. Its joint dimensions and gap match the complete character.':'Rigid interlocked torso links, not soft flexures. Legs, antlers and arms are shaped details, not extra moving joints.',
        'Print flat as exported and start with the fit sample. Keep slicer supports out of joint gaps. Inspect the sliced layers and free movement before making the full character.',
        'Physical fit and strength remain unverified. Small parts and narrow details need careful handling.']};
  }finally{if(!success)solids.forEach(s=>s.solid.delete());temps.reverse().forEach(o=>o.delete());}
}
