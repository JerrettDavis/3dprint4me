import {countdownLayout} from '../../../public/assets/js/customize/holiday-countdown.js';
import {blockText,fontText,fitCrossSection,unsupportedBlockChars} from '../../framework/text.js';
import {star,roundedRect} from '../../framework/shapes.js';

export default function build(p,{wasm,font,presentation=false}) {
  const {Manifold,CrossSection}=wasm,l=countdownLayout(p),temps=[],solids=[];
  const t=o=>{temps.push(o);return o;};
  const square=(w,h)=>t(CrossSection.square([w,h],true));
  const move=(o,x=0,y=0,z=0)=>t(o.translate([x,y,z]));
  const extrude=(cs,height,z=0)=>move(t(cs.extrude(height)),0,0,z);
  const union=items=>t(Manifold.union(items));
  const add=(name,color,solid)=>solids.push({name,color,solid:solid.translate([0,0,0])});
  const lettering=(text,w,h,label)=>{
    if(!font&&p.font!=='block')throw new Error('The writing font is not loaded. Choose a listed font or try again.');
    if(!font&&unsupportedBlockChars(text).length)throw new Error('The writing contains characters unavailable in the built-in font. Choose another font.');
    const raw=t(font?fontText(CrossSection,font,text):blockText(CrossSection,text));
    const fitted=t(fitCrossSection(raw,{maxWidth:w,maxHeight:h})),b=fitted.bounds();
    if(b.max[1]-b.min[1]<3)throw new Error(`${label} is too small to print clearly. Shorten the writing or increase the size.`);
    return fitted;
  };
  const face=solid=>move(t(solid.rotate([90,0,0])),0,2,3);
  const place=(solid,part,z=0)=>{
    if(!presentation||['fit','tiles'].includes(p.model_kind))return move(solid,part.box[0]-part.min[0],part.box[1]-part.min[1],z);
    if(part.type==='body')return face(solid);
    if(part.type==='stand')return solid;
    if(part.type==='tile'&&part.day===0)return move(solid,p.width_mm/2+p.tile_size_mm,0,0);
    const slot=l.slots.find(s=>s.day===(part.type==='marker'?p.marked_day:part.day));
    return face(move(solid,slot.x,slot.y,part.type==='marker'?l.markerZ:l.tileZ));
  };
  const track=(x,y)=>{
    const result=[],S=l.slotSize,R=l.rail;
    // 0.8 mm inward lips rise at 45 degrees; they retain the marker without
    // an unsupported horizontal roof spanning the tile's face.
    for(const side of [-1,1]) {
      const inner=side*S/2,outer=side*(S/2+R),tip=side*(S/2-0.8);
      const points=[[inner,l.floor],[outer,l.floor],[outer,l.slotRoof+2],[tip,l.slotRoof+2],[tip,l.slotRoof+0.8],[inner,l.slotRoof]];
      if(side<0)points.reverse();
      const section=t(CrossSection.ofPolygons([points]));
      // Only the lower corners retain the tile. Full-length inward caps trap
      // lower rows behind the next row's stop. Keep full-height guide walls,
      // with short lower clips so a 1.2 mm lift clears them before moving out.
      result.push(move(t(t(section.extrude(R+l.clipCapture)).rotate([90,0,0])),x,y-S/2+l.clipCapture));
      const wallPoints=[[inner,l.floor],[outer,l.floor],[outer,l.slotRoof+2],[inner,l.slotRoof+2]];
      if(side<0)wallPoints.reverse();
      const wall=t(CrossSection.ofPolygons([wallPoints]));
      result.push(move(t(t(wall.extrude(S+R)).rotate([90,0,0])),x,y+S/2));
    }
    // Keep the stop above the tile/marker stack but below the rail caps.
    // Coincident cap planes at their T junction create collinear export fins.
    result.push(move(extrude(square(S+2*R,R),l.slotRoof+1-l.floor,l.floor),x,y-S/2-R/2));
    return result;
  };
  let success=false;
  try {
    if(!l.fits)throw new Error('The complete print layout is too large. Print the body and complete tile set separately.');
    for(const part of l.parts) {
      if(part.type==='body'||part.type==='coupon') {
        const coupon=part.type==='coupon';
        const outline=coupon?square(...part.size):t(CrossSection.union(l.outline.map(poly=>t(CrossSection.ofPolygons([poly])))));
        let board=extrude(outline,l.thickness);
        const slots=coupon?[{x:0,y:0}]:l.slots;
        const holes=slots.map(s=>move(extrude(square(l.slotSize,l.slotSize+l.pocketHeadroom),l.thickness,l.floor),s.x,s.y+l.pocketHeadroom/2));
        board=t(board.subtract(union(holes)));
        board=union([board,...slots.flatMap(s=>track(s.x,s.y))]);
        let title=null;
        if(!coupon) {
          const letters=move(lettering(p.title,p.width_mm-12,6,'The title'),0,10);
          title=extrude(letters,0.6,l.thickness-0.6);
          board=t(board.subtract(title));
        }
        add(part.name,p.display_color,place(board,part));
        if(title)add('Display title',p.tile_color,place(title,part));
        if(!coupon) {
          // Raised plaque molding and a star crown are outside every open track.
          const trim=t(square(p.width_mm-4,16).subtract(square(p.width_mm-10,10)));
          let plaque=move(extrude(trim,1.6,l.thickness),0,10);
          if(p.style==='mantel') {
            // A slim, rounded gold perimeter finishes the rectangular display.
            // Its inner edge stays within 2 mm of the board edge, outside the
            // existing tracks; it never crosses a tile's lift-and-pull path.
            const outer=t(roundedRect(CrossSection,p.width_mm-1.6,l.mantelHeight-1.6,3.2));
            const inner=t(roundedRect(CrossSection,p.width_mm-4,l.mantelHeight-4,2));
            const ring=t(outer.subtract(inner));
            const perimeter=move(extrude(ring,1.2,l.thickness),0,l.mantelHeight/2);
            plaque=union([plaque,perimeter]);
          }
          add(p.style==='mantel'?'Mantel perimeter molding':'Plaque molding',p.marker_color,place(plaque,part));
          const crown=move(t(star(CrossSection,4.8,5,0.52)),0,l.crestY);
          add('Seasonal crest',p.marker_color,place(extrude(crown,1.8,l.thickness),part));
        }
      }else if(part.type==='stand') {
        const outer=square(...part.size),slot=square(20+p.slot_clearance_mm,4+p.slot_clearance_mm);
        const stand=extrude(t(outer.subtract(slot)),3);
        add(part.name,p.display_color,place(stand,part));
      }else if(part.type==='tile') {
        const tile=extrude(t(roundedRect(CrossSection,p.tile_size_mm,p.tile_size_mm,1.5)),l.tileThickness);
        add(part.name,p.tile_color,place(tile,part));
        if(part.day>=0) {
          const mark=part.day===0?t(star(CrossSection,p.tile_size_mm/4,5,0.5)):lettering(String(part.day),p.tile_size_mm-6,p.tile_size_mm-6,'The tile number');
          add(part.day===0?'Christmas symbol':`Day ${part.day} number`,p.writing_color,place(extrude(mark,0.6,l.tileThickness),part));
        }
      }else {
        const frame=t(square(p.tile_size_mm,p.tile_size_mm).subtract(square(p.tile_size_mm-4,p.tile_size_mm-3.2)));
        const grip=move(t(star(CrossSection,3,5,0.5)),0,p.tile_size_mm/2+1);
        const marker=extrude(t(frame.add(grip)),l.markerThickness);
        add(part.name,p.marker_color,place(marker,part));
      }
    }
    success=true;
    return {solids,title:'Holiday countdown',filenameBase:`holiday-countdown-${p.style}-${p.model_kind}`,
      warnings:[p.model_kind==='fit'?'Only one matching track, a blank tile and the sliding marker are included.':p.model_kind==='body'?'Only the display body and stand are included. Print the complete tile set with matching size and allowance.':p.model_kind==='tiles'?'Every numbered tile, the Christmas tile and the day marker are included. Print the display body separately with matching size and allowance.':'All numbered tiles, the Christmas tile, marker, display and stand are included.',
        'Print flat as exported. Start with the tile-and-track sample; physical fit, movement and stability remain unverified.',
        'Seat the display tongue in the stand. Set each tile into its pocket and lower it behind the short corner clips. To remove a tile or marker, lift it about 1.2 mm, then draw it forward; do not slide it toward the row above. Place the windowed star marker over the chosen day and lower it into the same clips. Replace day 1 with the Christmas tile on Christmas Day.',
        ['tiles','fit'].includes(p.model_kind)?'The preview retains the printable layout for this selected output.': 'The assembled preview shows the chosen marked day. The spare Christmas tile is beside the stand. Downloads always use the flat print layout.']};
  }finally{if(!success)solids.forEach(s=>s.solid.delete());temps.reverse().forEach(o=>o.delete());}
}
