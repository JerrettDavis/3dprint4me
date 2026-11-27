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
      const fitted=t(fitCrossSection(raw,{maxWidth:p.inner_width_mm-10,maxHeight:12}));
      const bounds=fitted.bounds();
      if(bounds.max[1]-bounds.min[1]<4) throw new Error('The name is too small to print clearly. Shorten it or increase the box width.');
      lettering=prism(fitted,0.6);
    }
    let ribbon=null;
    if(!coupon) {
      const a=square(Math.max(5,p.inner_width_mm*0.12),d.outer[1]+2);
      const b=t(square(d.outer[0]+2,Math.max(5,p.inner_length_mm*0.08)).translate([0,-p.inner_length_mm*0.24]));
      const cross=t(t(a.add(b)).intersect(outer));
      ribbon=prism(cross,0.6);
      if(lettering) ribbon=t(ribbon.subtract(lettering));
      lid=t(lid.subtract(ribbon));
    }
    if(lettering) lid=t(lid.subtract(lettering));
    const placed=solid=>{
      // Reflect the whole lid, not only the lettering. Turning the face-down
      // print over must restore the asymmetric cavity outline as well.
      const reflected=t(solid.mirror([0,1,0]));
      return presentation&&!coupon
        ?move(t(reflected.rotate([180,0,0])),0,0,d.bodyHeight+2)
        :move(reflected,d.lidX,d.min[1]+d.max[1]);
    };
    add(coupon?'Box rim coupon':'Box body',p.body_color,body);
    add(coupon?'Lid rim coupon':'Lid',p.body_color,placed(lid));
    if(ribbon&&!ribbon.isEmpty())add('Lid ribbon',p.detail_color,placed(ribbon));
    if(lettering)add('Name',p.name_color,placed(lettering));
    success=true;
    return {solids:owned,title:coupon?'Gift-box lid fit sample':'Christmas gift box',
      filenameBase:`holiday-gift-box-${coupon?'fit':p.shape}`,
      warnings:[coupon?'Only the rim fit sample is included. Test the fit before printing the full box.':'Print the box open-side up and the lid exterior-side down as exported. The mirrored flush name reads normally when the lid is turned over.',
        'Lid fit and strength require physical test prints. This is a lift-off lid, not a snap fit. No food-contact suitability is claimed.',
        ...(p.insert==='gift-card'?['The cradle fits a proposed card envelope of 85.6 × 54 × 0.8 mm. Check your card before printing.']:[])]};
  } finally {
    if(!success)owned.forEach(s=>s.solid.delete());
    temps.reverse().forEach(o=>o.delete());
  }
}
