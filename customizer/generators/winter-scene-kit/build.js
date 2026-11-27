import {sceneKitLayout} from '../../../public/assets/js/customize/winter-scene-kit.js';
import {blockText,fontText,fitCrossSection,unsupportedBlockChars} from '../../framework/text.js';

export default async function build(p,{wasm,font,presentation=false}) {
  const {CrossSection}=wasm,layout=sceneKitLayout(p),temps=[],solids=[];
  const t=o=>{temps.push(o);return o;};
  const polygon=points=>t(CrossSection.ofPolygons([points]));
  let success=false;
  try {
    if(layout.bounds.some(v=>v>216))throw new Error('The scene is too wide for the complete print layout. Reduce the scene width.');
    for(const part of layout.parts) {
      let outline=t(CrossSection.union(part.polygons.map(polygon)));
      if(part.cuts.length)outline=t(outline.subtract(t(CrossSection.union(part.cuts.map(polygon)))));
      let solid=t(outline.extrude(p.thickness_mm));
      let sign=null;
      if(part===layout.parts[0]&&p.model_kind!=='fit'&&p.name?.trim()) {
        if(!font&&p.font!=='block')throw new Error('The sign font is not loaded. Choose a listed font or try again.');
        if(!font&&unsupportedBlockChars(p.name).length)throw new Error('The sign contains characters unavailable in the built-in font. Choose another font.');
        const raw=t(font?fontText(CrossSection,font,p.name):blockText(CrossSection,p.name));
        const writing=t(fitCrossSection(raw,{maxWidth:p.width_mm*0.8,maxHeight:Math.min(6,layout.baseDepth*0.13),centerY:-layout.baseDepth*0.42}));
        const b=writing.bounds();
        if(b.max[1]-b.min[1]<3)throw new Error('The sign is too small to print clearly. Shorten it or increase the scene width.');
        sign=t(t(writing.extrude(0.6)).translate([0,0,p.thickness_mm-0.6]));
        solid=t(solid.subtract(sign));
      }
      const place=shape=>presentation?t(t(shape.rotate(part.rotation)).translate(part.translation)):t(shape.translate(part.print));
      solids.push({name:part.name,color:part.color==='detail'?p.detail_color:p.main_color,solid:place(solid).translate([0,0,0])});
      if(sign)solids.push({name:'Name sign',color:p.sign_color,solid:place(sign).translate([0,0,0])});
    }
    success=true;
    return {solids,title:p.model_kind==='fit'?'Winter scene fit sample':'Winter scene kit',filenameBase:`winter-scene-kit-${p.model_kind==='fit'?'fit':p.scene}`,
      warnings:[p.model_kind==='fit'?'Only the matching tab-and-slot sample is included.':'All required scene pieces are included, flat on the print bed. The assembled display is a separate preview.',
        'Print the fit sample first. Physical fit, strength and removal remain unverified; do not force a tight tab.',
        ...(p.model_kind==='fit'?[]:p.scene==='reindeer-sleigh'?['1. Seat the reindeer and both runners in the base. 2. Lower the slotted sleigh seat onto the two runner tabs.']:['1. Seat each pair of gables in the matching base slots. 2. Lower each slotted roof panel onto the gable tabs. 3. Seat any trees in their base slots. The houses have open sides. No glue is required by the design.'])]};
  } finally {if(!success)solids.forEach(s=>s.solid.delete());temps.reverse().forEach(o=>o.delete());}
}
