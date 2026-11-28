import {giftBoxDimensions,giftBoxOutline} from '../../../public/assets/js/customize/holiday-gift-box.js';
import {blockText,fontText,fitCrossSection,unsupportedBlockChars} from '../../framework/text.js';

export default async function build(input,ctx) {
  const {wasm,font,presentation=false}=ctx,{Manifold,CrossSection}=wasm;
  const coupon=input.model_kind==='fit';
  const p=coupon?{...input,shape:'present',inner_width_mm:24,inner_length_mm:18,inner_height_mm:8,insert:'none',name:''}:input;
  const d=giftBoxDimensions(p),temps=[],owned=[];
  const t=o=>{temps.push(o);return o;};
  const add=(name,color,solid)=>{const copy=solid.translate([0,0,0]);owned.push({name,color,solid:copy});};
  const prism=(section,height,z=0)=>t(t(section.extrude(height)).translate([0,0,z]));
  const square=(w,h)=>t(CrossSection.square([w,h],true));
  const move=(solid,x=0,y=0,z=0)=>t(solid.translate([x,y,z]));
  let success=false;
  try {
    const pieces=giftBoxOutline(p).map(poly=>t(CrossSection.ofPolygons([poly])));
    const cavity=t(CrossSection.union(pieces));
    const outer=t(cavity.offset(d.wall,'Round',2,64));
    let body=t(prism(outer,d.bodyHeight).subtract(prism(cavity,d.bodyHeight+1,d.floor)));
    if(p.insert==='gift-card') {
      const [cw,cl]=d.card;
      const outside=square(cw+2,cl+2),inside=square(cw,cl);
      let rails=t(outside.subtract(inside));
      const finger=square(22,cl+5);
      rails=t(rails.subtract(finger));
      body=t(body.add(prism(rails,1.8,d.floor-0.1)));
    }
    const skirtOuter=t(cavity.offset(-d.clearance,'Round',2,64));
    const skirtInner=t(cavity.offset(-d.clearance-d.wall,'Round',2,64));
    const skirt=t(skirtOuter.subtract(skirtInner));
    let lid=t(prism(outer,2).add(prism(skirt,d.skirtHeight,2)));
    // Exterior decoration is flush at Z=0, so the lid prints face-down without
    // bridging its skirt. The assembled display flips it onto the box.
    let lettering=null;
    const name=p.name?.trim();
    if(name) {
      if(!font&&p.font!=='block') throw new Error('The name font is not loaded. Choose a listed font or try again.');
      if(!font&&unsupportedBlockChars(name).length) throw new Error('The name contains characters unavailable in the built-in font. Choose another font.');
      const raw=t(font?fontText(CrossSection,font,name):blockText(CrossSection,name));
      const fitted=t(fitCrossSection(raw,{maxWidth:p.inner_width_mm-10,maxHeight:12,centerY:p.inner_length_mm*0.22}));
      const bounds=fitted.bounds();
      if(bounds.max[1]-bounds.min[1]<4) throw new Error('The name is too small to print clearly. Shorten it or increase the box width.');
      lettering=prism(fitted,0.6);
    }
    let ribbon=null;
    let sideRibbon=null;
    if(!coupon) {
      const a=square(Math.max(5,p.inner_width_mm*0.12),d.outer[1]+2);
      const b=t(square(d.outer[0]+2,Math.max(5,p.inner_length_mm*0.08)).translate([0,-p.inner_length_mm*0.24]));
      const cross=t(t(a.add(b)).intersect(outer));
      ribbon=prism(cross,0.6);
      if(lettering) ribbon=t(ribbon.subtract(lettering));
      lid=t(lid.subtract(ribbon));
      const rimOutline=t(outer.offset(0.8,'Round',2,64));
      const shell=t(rimOutline.subtract(outer));
      sideRibbon=prism(t(shell.intersect(t(a.add(b)))),d.bodyHeight-1);
      // The rounded lip grows from a contained lower profile, rather than
      // beginning as an unsupported 0.8 mm horizontal shelf. Uniform drafting
      // preserves the exact upper outline for every original box silhouette.
      let lo=0,hi=1;
      for(let i=0;i<20;i++) {
        const mid=(lo+hi)/2,candidate=t(rimOutline.scale(mid)),outside=t(candidate.subtract(outer));
        if(outside.area()<1e-6)lo=mid;else hi=mid;
      }
      const lowerScale=Math.max(.01,lo-1e-5),lower=t(rimOutline.scale(lowerScale));
      const maxRadius=Math.max(...rimOutline.toPolygons().flat().map(([x,y])=>Math.hypot(x,y)));
      // Every corresponding contour point moves no farther horizontally than
      // this height: the complete shoulder therefore stays within 45 degrees.
const shoulderHeight=Math.max(.8,(1-lowerScale)*maxRadius+.05),shoulderZ=d.bodyHeight-2-shoulderHeight;
// Continue the draft through the straight rim and clip its growth at the
// original outline. A single solid avoids coincident faces at the shoulder
// seam, which otherwise produce collinear triangles after mesh export.
const draftHeight=shoulderHeight+2,topScale=1+(1/lowerScale-1)*draftHeight/shoulderHeight;
const draft=move(t(lower.extrude(draftHeight,0,0,[topScale,topScale])),0,0,shoulderZ);
const shoulder=t(t(draft.intersect(prism(rimOutline,draftHeight,shoulderZ))).subtract(prism(cavity,draftHeight+.1,shoulderZ-.05)));
body=t(t(body.add(shoulder)).subtract(sideRibbon));
    }
    if(lettering) lid=t(lid.subtract(lettering));
    let bodyCuff=null,lidCuff=null;
    if(!coupon&&p.shape==='stocking'){
      const low=p.inner_length_mm*.35,high=d.max[1]+1;
      const cuff=t(square(d.outer[0]*2+4,high-low).translate([0,(high+low)/2]));
      bodyCuff=t(body.intersect(prism(cuff,d.bodyHeight+1)));
      lidCuff=t(lid.intersect(prism(cuff,2+d.skirtHeight)));
      body=t(body.subtract(bodyCuff));lid=t(lid.subtract(lidCuff));
    }
    const placed=solid=>{
      // Reflect the whole lid, not only the lettering. Turning the face-down
      // print over must restore the asymmetric cavity outline as well.
      const reflected=t(solid.mirror([0,1,0]));
      return presentation&&!coupon
        ?move(t(reflected.rotate([180,0,0])),0,0,d.bodyHeight+2)
        :move(reflected,d.lidX,d.min[1]+d.max[1]);
    };
    add(coupon?'Box rim coupon':'Box body',p.body_color,body);
    if(bodyCuff&&!bodyCuff.isEmpty())add('Box stocking cuff',p.name_color,bodyCuff);
    if(lidCuff&&!lidCuff.isEmpty())add('Lid stocking cuff',p.name_color,placed(lidCuff));
    if(sideRibbon&&!sideRibbon.isEmpty())add('Box wrapping bands',p.detail_color,sideRibbon);
    add(coupon?'Lid rim coupon':'Lid',p.body_color,placed(lid));
    if(ribbon&&!ribbon.isEmpty())add('Lid ribbon',p.detail_color,placed(ribbon));
    if(lettering)add('Name',p.name_color,placed(lettering));
    if(!coupon) {
      // Two tapered folded loops, a gathered knot and swept split tails form a
      // single bed-backed piece. It is attached after the face-down lid prints.
      const ellipsoid=(x,y,z,rx,ry,rz)=>move(t(t(Manifold.sphere(1,32)).scale([rx,ry,rz])),x,y,z);
      const bowWidth=Math.min(46,Math.max(28,p.inner_width_mm*0.7)),half=bowWidth/2,loops=[];
      for(const side of [-1,1]) {
        // Broad bed contacts and <=45-degree lower contours replace the steep
        // underside of the former nearly tangent ellipsoids. Upper folds and
        // open loop hollows remain sculptural and require no printed supports.
        const outerEnd=ellipsoid(side*(half-6),3.2,1.9,6,5,3.7);
        const gathered=ellipsoid(side*2,0,1.7,3.3,2.4,2.8);
        const outside=t(Manifold.hull([outerEnd,gathered]));
        const hollow=ellipsoid(side*(half*0.57),2.4,5.1,half*0.27,2.4,2.9);
        loops.push(t(outside.subtract(hollow)));
      }
      const tails=t(CrossSection.ofPolygons([[[-3,0],[-5,-5],[-9,-10],[-13,-14],[-9,-14],[-7,-12],[-6,-16],[-2,-9],[1,-3]],[[3,0],[-1,-3],[2,-9],[6,-16],[7,-12],[9,-14],[13,-14],[9,-10],[5,-5]]]));
      const bow=t(t(Manifold.union([...loops,ellipsoid(0,0,2.3,4.1,4.2,3.7),prism(tails,1.8)])).intersect(move(t(Manifold.cube([60,40,16],true)),0,0,8)));
      add('Gift bow',p.detail_color,presentation?move(bow,0,-p.inner_length_mm*0.18,d.bodyHeight+2):move(bow,d.min[0]+half,d.min[1]-12.5));
    }
    success=true;
    return {solids:owned,title:coupon?'Gift-box lid fit sample':'Christmas gift box',
      filenameBase:`holiday-gift-box-${coupon?'fit':p.shape}`,
      warnings:[coupon?'Only the rim fit sample is included. Test the fit before printing the full box.':'Print the box open-side up, the lid exterior-side down, and the separate bow flat as exported. Attach the bow to the lid with a small amount of adhesive after printing. The mirrored flush name reads normally when the lid is turned over.',
        'Lid fit and strength require physical test prints. This is a lift-off lid, not a snap fit. No food-contact suitability is claimed.',
        ...(p.insert==='gift-card'?['The cradle fits a proposed card envelope of 85.6 × 54 × 0.8 mm. Check your card before printing.']:[])]};
  } finally {
    if(!success)owned.forEach(s=>s.solid.delete());
    temps.reverse().forEach(o=>o.delete());
  }
}
