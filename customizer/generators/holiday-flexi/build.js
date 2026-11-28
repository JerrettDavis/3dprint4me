import {flexiLayout} from '../../../public/assets/js/customize/holiday-flexi.js';
import {jointPair,jointSpec,jointLink,capsule} from '../skeleton/geometry.js';
import {sculptedDome} from './sculpt.js';

export default function build(p,{wasm}) {
  const {Manifold,CrossSection}=wasm,l=flexiLayout(p),temps=[],solids=[];
  const t=o=>{if(!temps.includes(o))temps.push(o);return o;},s={wasm,t},L=p.length_mm,k=L/100;
  const ellipse=(x,y,rx,ry)=>t(t(t(CrossSection.circle(1,64)).scale([rx,ry])).translate([x,y]));
  const rect=(x,y,w,h)=>t(t(CrossSection.square([w,h],true)).translate([x,y]));
  const beam=(a,b,w)=>capsule(s,a,b,w);
  const union2=items=>t(CrossSection.union(items));
  const union3=items=>t(Manifold.union(items));
  const prism=(cs,h,z=0)=>t(t(cs.extrude(h)).translate([0,0,z]));
  const dome=(x,y,rx,ry,h,extra={})=>sculptedDome(s,{x,y,rx,ry,height:h,...extra});
  const limb=(a,b,w,h)=>dome((a[0]+b[0])/2,(a[1]+b[1])/2,Math.hypot(b[0]-a[0],b[1]-a[1])/2+w/2,w/2,h,{angle:Math.atan2(b[1]-a[1],b[0]-a[0])*180/Math.PI});
  const add=(name,color,solid)=>{if(!solid.isEmpty())solids.push({name,color,solid:solid.translate([0,0,0])});};
  const gauss=(x,y,cx,cy,rx,ry)=>Math.exp(-(((x-cx)/rx)**2+((y-cy)/ry)**2));
  let success=false;
  try {
    if(l.coreWidth<6.5)throw new Error('Use fewer torso segments or increase the character length.');
    const spec=jointSpec(l.jointOptions);
    if(Math.abs(spec.radius-l.radius)>1e-8)throw new Error('The joint layout is unavailable. Please try again.');
    const joints=l.joints.map(j=>jointPair(s,l.jointOptions,j.a,[1,0]));
    for(const [i,seg]of l.segments.entries()) {
      const cx=(seg.start+seg.end)/2,last=i===l.segments.length-1,f=i/(l.segments.length-1);
      const structural=[],face=[],accent=[],trim=[],nose=[],raised=[],reservedJoints=[];
      if(l.coupon)structural.push(prism(ellipse(cx,0,l.coreWidth/2,5),l.depth));
      else {
        const snow=p.character==='snowman',cookie=p.character==='gingerbread';
        const breadth=snow?L*(.18-.065*f):cookie?L*(.135-.025*f):L*(.135-.015*Math.sin(f*Math.PI));
        const start=l.segments[0].start,finish=l.segments.at(-1).end;
        const torsoStart=start;
        const left=i===0?start:l.joints[i-1].a[0]+l.centerRadius/2+p.clearance_mm/2;
        const right=last?finish:l.joints[i].a[0]+l.centerRadius/2-p.clearance_mm/2;
        // Fan the shell seams open beyond the joint center, retaining useful
        // independent movement instead of surrounding a movable joint in a
        // pair of nearly touching rigid walls.
        const ml=i>0?50*k*.075:0,mr=!last?50*k*.075:0;
        const cell=prism(t(CrossSection.ofPolygons([[left+ml,-50*k],[right-mr,-50*k],[right,0],[right-mr,50*k],[left+ml,50*k],[left,0]])),30*k);
        const snowBreadth=Math.min(breadth,(right-left)*(i===0?.52:.40));
        const torsoShape=snow?dome((left+right)/2,0,(right-left)/2,snowBreadth,8.8*k):cookie
          ?dome((torsoStart+finish)/2,0,(finish-torsoStart)/2,L*.145,6.5*k,{power:2.7,surface:(u,v)=>.6*k*Math.exp(-v*v*3)*Math.cos(u*3)})
          :union3([dome((start+finish)/2,0,(finish-start)/2,L*.108,7.4*k),dome(start+(finish-start)*.22,0,(finish-start)*.22,L*.148,8.2*k),dome(start+(finish-start)*.78,0,(finish-start)*.22,L*.145,8.8*k)]);
        let torso=t(torsoShape.intersect(cell));
        // Lift the central cookie pelvis above its two feet. The flat notch
        // removes a third low toe while retaining broad upper thigh overlaps.
        const pelvisFront=cookie&&i===0?Math.max(start,Math.min(L*.075,seg.end-2*k)):null;
        const pelvisClip=pelvisFront!==null?prism(rect((pelvisFront+L)/2,0,L-pelvisFront,L),30*k):null;
        if(pelvisClip)torso=t(torso.intersect(pelvisClip));
        // Preserve the exact joint's moving partner, expanded by the selected
        // gap. This lets full haunch/chest shells surround the mechanism.
        const exclusions=reservedJoints;
        const reserved=(j,angle,offset)=>t(t(t(jointLink(s,l.jointOptions,angle,p.clearance_mm+.03)).rotate([0,0,-90])).translate([j.a[0]+offset,0,0]));
        if(i>0)exclusions.push(reserved(l.joints[i-1],45,0));
        if(!last)exclusions.push(reserved(l.joints[i],-45,l.centerRadius));
        if(exclusions.length)torso=t(torso.subtract(union3(exclusions)));
        if(!snow||!last)structural.push(torso);
        if(cookie&&i===0) {
          // A full rounded pelvis joins both thighs to the lower torso.
          // Its root overlaps the shortened cookie body by several mm even
          // when a long model has a small or intermediate section count.
          let hips=t(dome(cx,0,Math.min(l.coreWidth*.49,7*k),10*k,6*k).intersect(cell));
          hips=t(hips.intersect(pelvisClip));
          if(exclusions.length)hips=t(hips.subtract(union3(exclusions)));
          structural.push(hips);
        }
        if(i===0&&p.attachment==='loop')structural.push(prism(t(ellipse(4,0,4,4).subtract(ellipse(4,0,1.8,1.8))),2.8),limb([6.5,0],[cx,0],3.6,2.8));
        // Substantial paired haunches/forelegs, or the cookie's own short arms
        // and broad feet. All roots live inside their segment's core envelope.
        if(cookie&&(i===0||last))for(const side of [-1,1]) {
          const footX=L*.05;
          const end=i===0?[footX,side*L*.105]:[cx-L*.055,side*L*.21];
          const start=i===0?[cx+Math.min(3*k,l.coreWidth*.15),side*L*.025]:[cx,side*L*.07];
          structural.push(limb(start,end,Math.min(l.coreWidth*.8,9*k),6.2*k));
          structural.push(dome(...end,i===0?5*k:5.5*k,5.2*k,5.5*k,{power:2.5,angle:i===0?0:side*35}));
          const dx=start[0]-end[0],dy=start[1]-end[1],distance=Math.hypot(dx,dy),cuff=[end[0]+dx*.24,end[1]+dy*.24],half=4.5*k;
          trim.push(i===0?rect(footX+2*k,end[1],1.5*k,8.6*k):beam([cuff[0]-dy/distance*half,cuff[1]+dx/distance*half],[cuff[0]+dy/distance*half,cuff[1]-dx/distance*half],1.4*k));
        }
        if(!snow&&!cookie&&(i===0||last))for(const side of [-1,1]) {
          const legX=cx+(i===0?-1:1)*Math.min(1.5*k,l.coreWidth*.1),endY=side*L*(cookie?.205:.205);
          const knee=[cx+(i===0?1:-1)*Math.min(k,l.coreWidth*.07),side*L*.145];
          structural.push(limb([cx,side*breadth*.35],knee,Math.min(l.coreWidth*.65,6.5*k),5.8*k),limb(knee,[legX,endY],Math.min(l.coreWidth*.60,5.8*k),5.2*k));
          structural.push(dome(legX,endY,Math.min(l.coreWidth*.46,(cookie?6:4.8)*k),(cookie?5:4.5)*k,4.5*k,{power:2.7}));
          face.push(rect(legX,endY+side*2.5*k,Math.min(l.coreWidth*.94,9.9*k),5.1*k));
        }
        if(snow&&i===Math.floor((l.segments.length-1)/2))for(const side of [-1,1]) {
          const root=[cx,side*snowBreadth*.75],tip=[cx,side*L*.25];
          structural.push(limb(root,tip,3.8*k,3.4*k));
          face.push(beam(root,tip,3.9*k));
          for(const dx of [-1,1]) {
            const branch=[cx+dx*Math.min(3.6*k,l.coreWidth*.25),side*L*.225];
            structural.push(limb([cx,side*L*.185],branch,2.8*k,2.7*k));
            face.push(beam([cx,side*L*.185],branch,2.9*k));
          }
        }
        if(i===0&&!snow&&!cookie) {
          structural.push(dome(cx,-L*.105,Math.min(l.coreWidth*.42,4*k),6*k,4.8*k,{angle:-18}));
        }
        if(!snow&&!cookie&&i>0) {
          // One long belly and a neck-connected bib, rather than a button on
          // every cell. The rump remains brown. Clip color to sculpture below
          // so the cream cannot thicken the captured mechanical joint roots.
          const low=left+ml+2*k,high=right-mr-1.5*k;
          if(last)trim.push(t(union2([ellipse(L*.60,0,L*.085,L*.09),rect(L*.66,0,L*.10,L*.12)]).intersect(rect((low+L)/2,0,L-low,L))));
          else trim.push(ellipse((low+high)/2,0,(high-low)/2,Math.min(L*.072,(high-low)/4)));
        }
        // Raised cookie piping / coal buttons follow the curved upper skin.
        if(!last) {
          if(cookie) {
            for(const side of [-1,1])trim.push(beam([Math.max(seg.start+1,torsoStart),side*L*.085],[seg.end-1,side*L*.085],1.3*k));
            if(i>0)accent.push(ellipse(cx,0,1.8*k,1.8*k));
          }else if(snow)for(const y of [-3,3])face.push(ellipse(cx,y*k,1.5*k,1.5*k));
        }
        if(last) {
          const headStart=snow?left+1.5*k:L*.7;
          const headEnd=snow?L*.91:L;
          const hx=snow?(headEnd+headStart)/2:L*(cookie?.85:.81),hy=0,rx=snow?(headEnd-headStart)/2:L*(cookie?.15:.13);
          const ry=snow?Math.min(L*.145,rx*.9):L*(cookie?.155:.118);
          let neck=limb([snow?seg.start+1:seg.end-1,0],[hx-3*k,0],snow?12*k:cookie?10*k:11*k,snow?7*k:6*k);
          if(snow) {neck=t(neck.intersect(cell));if(exclusions.length)neck=t(neck.subtract(union3(exclusions)));}
          structural.push(neck);
          // Eye sockets, full cheeks and a pear-shaped forehead are generated
          // into this single smooth surface, visible in uncolored clay views.
          structural.push(dome(hx,hy,rx,ry,(cookie?8.6:snow?9.2:9)*k,{power:cookie?2.3:2,surface:(u,v)=>{
            let h=(cookie?.5:2.1)*k*gauss(u,v,-.46,0,.45,.7);
            for(const side of [-1,1]) {
              h+=.9*k*gauss(u,v,-.18,side*.55,.32,.27);
              h-=1.45*k*gauss(u,v,.18,side*.43,.24,.25);
              h+=.55*k*gauss(u,v,.38,side*.43,.2,.29);
            }
            return h;
          }}));
          for(const side of [-1,1]) {
            const ey=side*ry*.43;
            face.push(ellipse(hx+rx*.17,ey,(snow||cookie?1.8:1.35)*k,(snow||cookie?2.2:1.85)*k));
            trim.push(ellipse(hx+rx*.23,ey+side*.45*k,(snow||cookie?.65:.42)*k,(snow||cookie?.65:.42)*k));
          }
          // Curved smile, not a rectangular mouth stripe.
          if(snow||cookie) {
            const smile=[];
            for(let j=0;j<14;j++) {
              const v=-.52+j/13*1.04,y=v*ry;
              smile.push(ellipse(hx-rx*(.52-.3*(v/.52)**2),y,.65*k,.75*k));
            }
            face.push(union2(smile));
          }else {
            // Stroke one smooth U with offset edges and two round endcaps.
            // A narrow continuous strip reads as a smile rather than beads.
            const half=2.7*k,drop=1.6*k,r=.4*k,base=hx-rx*.75,outer=[],inner=[];
            for(let j=0;j<=32;j++) {
              const y=-half+2*half*j/32,x=base+drop*(y/half)**2;
              const slope=2*drop*y/(half*half),norm=Math.hypot(1,slope),dx=r/norm,dy=-r*slope/norm;
              outer.push([x+dx,y+dy]);inner.push([x-dx,y-dy]);
            }
            const strip=t(CrossSection.ofPolygons([...outer,...inner.reverse()]));
            face.push(union2([strip,ellipse(base+drop,-half,r,r),ellipse(base+drop,half,r,r)]));
          }
          if(!snow&&!cookie) {
            // A separate pear-shaped muzzle gives the face a real profile.
            structural.push(dome(hx-rx*.46,0,rx*.54,ry*.56,11.2*k,{power:1.6}));
            trim.push(ellipse(hx-rx*.46,0,rx*.54,ry*.56));
            raised.push({kind:'nose',solid:dome(hx-rx*.44,0,3.0*k,3.3*k,16*k,{power:2.2})});
            for(const side of [-1,1]) {
              const ear=[L*.835,side*L*.155];
              structural.push(dome(...ear,7.4*k,3.7*k,4.7*k,{power:1.35,angle:side*50}));
              trim.push(t(t(ellipse(0,0,4.7*k,1.7*k).rotate(side*50)).translate(ear)));
              const a=[L*.895,side*L*.065],b=[L*.945,side*L*.112],c=[L*.982,side*L*.170];
              const antler=(start,end,width,height)=>{structural.push(limb(start,end,width*k,height*k));trim.push(beam(start,end,width*k));};
              antler(a,b,4.1,4);antler(b,c,3.1,3.1);
              antler([L*.925,side*L*.092],[L*.958,side*L*.065],2.9,2.9);
              antler([L*.947,side*L*.115],[L*.979,side*L*.112],2.8,2.8);
              antler([L*.966,side*L*.145],[L*.968,side*L*.202],2.8,2.8);
              // Rounded rack tips set the actual requested overall length.
              structural.push(dome(L-1.5*k,side*L*.170,1.5*k,1.5*k,2.8*k));
              trim.push(ellipse(L-1.5*k,side*L*.170,1.5*k,1.5*k));
            }
            raised.push({kind:'accent',solid:dome(L*.68,0,2.1*k,9.4*k,7.2*k)});
            accent.push(ellipse(L*.70,-L*.065,2.5*k,5.3*k));
          }else if(snow) {
            // Rounded brim and crown keep the complete hat flat on its back.
            structural.push(dome(L*.915,0,2.5*k,15*k,4.8*k,{power:3}),dome(L*.9575,0,4.25*k,10*k,5.7*k,{power:4}));
            face.push(rect(L*.96,0,L*.10,30*k),ellipse(L*.915,0,2.55*k,15.1*k));
            accent.push(rect(L*.93,0,1.5*k,20*k));
            const carrot=dome(hx-rx*.26,0,rx*.3,2.4*k,11.2*k,{power:1.5});
            raised.push({kind:'nose',solid:carrot});
            const scarfX=hx-rx*.85;
            raised.push({kind:'accent',solid:dome(scarfX,0,3.5*k,12*k,8.2*k,{power:2.5})});
            structural.push(limb([scarfX+1*k,-3*k],[scarfX+2*k,-13*k],5*k,4*k));
            accent.push(ellipse(scarfX+2*k,-9*k,2.3*k,5*k));
          }else {
            accent.push(ellipse(cx,0,1.8*k,1.8*k));
            trim.push(t(ellipse(hx,0,rx*.87,ry*.87).subtract(ellipse(hx,0,rx*.87-1.3*k,ry*.87-1.3*k))));
            raised.push({kind:'accent',solid:dome(L*.69,0,2.7*k,5.8*k,6.9*k,{power:2.8})});
          }
          if(snow) {
            // The enlarged snow head reaches the last joint rather than
            // sitting above a neck. Reserve its moving partner throughout
            // the head/scarf mass, not only in the former torso shell.
            const headCell=prism(t(CrossSection.ofPolygons([[left+ml,-50*k],[L,-50*k],[L,50*k],[left+ml,50*k],[left,0]])),30*k);
            const reserve=exclusions.length?union3(exclusions):null;
            const protect=solid=>{let out=t(solid.intersect(headCell));if(reserve)out=t(out.subtract(reserve));return out;};
            for(let n=0;n<structural.length;n++)structural[n]=protect(structural[n]);
            for(const feature of raised)feature.solid=protect(feature.solid);
          }
        }
      }
      const decorativeSkin=!l.coupon&&p.character==='reindeer'?union3(structural):null;
      if(i>0) {
        structural.push(joints[i-1].distal);
        const b=l.joints[i-1].a[0]+l.centerRadius;
        structural.push(prism(beam([b+l.centerRadius,0],[seg.start+.2,0],2.2),l.beamDepth));
      }
      if(!last) {
        structural.push(joints[i].proximal);
        const a=l.joints[i].a[0];
        structural.push(prism(beam([seg.end-.2,0],[a-l.centerRadius,0],2.2),l.beamDepth));
      }
      const plain=union3(structural);
      let body=union3([plain,...raised.map(r=>r.solid)]),occupied=null;
      // Real relief stands proud of the face. Its curved top is separated
      // from the body surface, avoiding near-coincident colored top facets.
      // Full-depth embedded roots give a simple robust material interface.
      const partition=(name,color,cutter)=>{
        const region=occupied?t(cutter.subtract(occupied)):cutter;
        body=t(body.subtract(region));add(`Segment ${i+1} ${name}`,color,region);
        occupied=occupied?union3([occupied,region]):region;
      };
      for(const kind of ['nose','accent']) {
        const items=raised.filter(r=>r.kind===kind).map(r=>r.solid);
        if(!items.length)continue;
        partition(`details ${kind}`,kind==='nose'?(p.nose_color||'#d94738'):p.accent_color,union3(items));
      }
      const colors=[['face',p.face_color,face,1.14],['details icing',p.trim_color||'#f6dfb1',trim,1.10],['details',p.accent_color,accent,1.12]];
      for(const [name,color,shapes,lift]of colors)if(shapes.length) {
        const template=t((name==='details icing'&&decorativeSkin?decorativeSkin:plain).scale([1,1,lift]));
        let detail=t(prism(union2(shapes),20*k).intersect(template));
        // Lifting a shell also lifts its cutout roof. Reapply the original
        // unscaled keep-out so the bib cannot intrude into a captured loop.
        if(name==='details icing'&&decorativeSkin&&reservedJoints.length)detail=t(detail.subtract(union3(reservedJoints)));
        partition(name,color,detail);
      }
      add(`Segment ${i+1} body`,p.body_color,body);
    }
    success=true;
    return {solids,title:l.coupon?'Holiday joint fit sample':'Sculpted holiday flexi friend',filenameBase:`holiday-flexi-${l.coupon?'joint-fit':p.character}`,
      warnings:[l.coupon?'Only the two-link fit sample is included. Its joint dimensions and gap match the complete character.':'Rounded flat-backed character with rigid interlocked torso links. Legs, ears, antlers and arms are sculpted details, not additional moving joints.',
        'Print on the flat back as exported. Start with the unchanged joint fit sample; keep supports out of captured joints and inspect the sliced layers before printing the full character.',
        'Physical fit and strength remain unverified. Antler branches and small details need careful handling; this is a decorative articulated model.']};
  }finally{if(!success)solids.forEach(s=>s.solid.delete());temps.reverse().forEach(o=>o.delete());}
}
