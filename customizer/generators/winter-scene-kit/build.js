import {sceneKitLayout} from '../../../public/assets/js/customize/winter-scene-kit.js';
import {blockText,fontText,fitCrossSection,unsupportedBlockChars} from '../../framework/text.js';

// Caller owns both CrossSections. Kept separate until the window is unioned so
// bearing inside the surrounding ring can be measured independently.
export function oculusMullions(CrossSection,centerY,radius) {
  const rectangle=(w,h)=>CrossSection.ofPolygons([[[-w/2,centerY-h/2],[w/2,centerY-h/2],[w/2,centerY+h/2],[-w/2,centerY+h/2]]]);
  const span=2*(radius+.6);
  return [rectangle(.9,span),rectangle(span,.9)];
}

export default async function build(p,{wasm,font,presentation=false}) {
  const {CrossSection,Manifold}=wasm,layout=sceneKitLayout(p),temps=[],solids=[];
  const t=o=>{temps.push(o);return o;};
  const polygon=points=>t(CrossSection.ofPolygons([points]));
  const rectangle=(x,y,w,h)=>polygon([[x-w/2,y-h/2],[x+w/2,y-h/2],[x+w/2,y+h/2],[x-w/2,y+h/2]]);
  const ellipse=(x,y,rx,ry)=>polygon(Array.from({length:32},(_,i)=>[x+rx*Math.cos(i*Math.PI/16),y+ry*Math.sin(i*Math.PI/16)]));
  const extrude=(cs,height,z=0)=>t(t(cs.extrude(height)).translate([0,0,z]));
  const union=items=>t(Manifold.union(items));
  const orb=(x,y,z,rx,ry,rz)=>t(t(t(Manifold.sphere(1,20)).scale([rx,ry,rz])).translate([x,y,z]));
  const thickness=p.thickness_mm,W=p.width_mm;
  let success=false;
  try {
    if(layout.bounds.some(v=>v>216))throw new Error('The scene is too wide for the complete print layout. Reduce the scene width.');
    for(const part of layout.parts) {
      const outline=t(CrossSection.union(part.polygons.map(polygon))),features=[];
      let solid=extrude(outline,part.present?.height||thickness);
      const recesses=[],surfaceCuts=[],icingSections=[],candySections=[];
      const confection=p.scene==='gingerbread-house'&&Boolean(part.architecture);
      let deerNose=null,icing=null,candy=null;
      if(part.architecture) {
        const a=part.architecture,{w,h,rise}=a,frame=Math.max(.8,Math.min(1.3,w*.025));
        const framed=(shape,inner)=>{
          const border=t(shape.subtract(inner));
          features.push(extrude(border,1.8,thickness-.05));
          if(confection)icingSections.push(border);
          recesses.push(extrude(inner,1.6,thickness-.8));
        };
        const window=(x,y,ww,hh)=>{
          const outer=rectangle(x,y,ww,hh),inner=rectangle(x,y,ww-2*frame,hh-2*frame);
          framed(outer,inner);
          // Real recessed panes and dimensional crossed glazing bars.
          const upright=rectangle(x,y,frame*.8,hh-frame),crossbar=rectangle(x,y,ww-frame,frame*.8);
          features.push(extrude(upright,1.25,thickness-.25),extrude(crossbar,1.25,thickness-.25));
          if(confection)icingSections.push(upright,crossbar,rectangle(x,y-hh/2-.3,ww+1.4,1.25),ellipse(x,y+hh/2,ww*.56,1.15));
          features.push(orb(x,y+hh/2,thickness+.65,ww*.56,1.15,1.1));
          features.push(extrude(rectangle(x,y-hh/2-.3,ww+1.4,1.25),1.85,thickness-.05));
        };
        if(a.front) {
          const ww=Math.max(4,w*.20),hh=Math.max(5,h*.29);
          window(-w*.29,h*.57,ww,hh);window(w*.29,h*.57,ww,hh);
          const doorW=Math.max(5,w*.20),doorH=h*.46;
          const arch=(width,height)=>t(CrossSection.union([rectangle(0,height*.42,width,height*.84),ellipse(0,height*.84,width/2,height*.16)]));
          const door=arch(doorW,doorH),inner=t(arch(doorW-2*frame,doorH-frame).translate([0,frame*.5]));
          framed(door,inner);
          features.push(orb(doorW*.22,doorH*.43,thickness-.15,.85,.85,.9));
          if(confection){
            candySections.push(ellipse(doorW*.22,doorH*.43,.9,.9));
            for(const side of [-1,1]){
              features.push(orb(side*w*.29,4.2,thickness-.1,2,2,1.9));
              candySections.push(ellipse(side*w*.29,4.2,2,2));
            }
          }
          features.push(extrude(rectangle(0,1,doorW+3,2),1.8,thickness-.05));
        } else {
          const ww=Math.max(4,Math.min(w*.28,w-4)),hh=Math.max(5,h*.30);
          if(w>26){window(-w*.23,h*.56,ww,hh);window(w*.23,h*.56,ww,hh);}
          else window(0,h*.56,ww,hh);
        }
        if(rise) {
          const y=h+rise*.36,r=Math.max(2,w*.065);
          const outer=ellipse(0,y,r+frame,r+frame),inner=ellipse(0,y,r,r);
          framed(outer,inner);features.push(...oculusMullions(CrossSection,y,r).map(section=>extrude(t(section),1.2,thickness-.2)));
          // A substantial scalloped icing fascia follows the gable pitch.
          for(const side of [-1,1]) {
            const dx=side*w/2,dy=-rise,len=Math.hypot(dx,dy),nx=-dy/len*.65,ny=dx/len*.65;
            const fascia=polygon([[-nx,h+rise-ny],[dx-nx,h-ny],[dx+nx,h+ny],[nx,h+rise+ny]]);
            features.push(extrude(fascia,1.05,thickness-.05));
            if(confection){
              icingSections.push(fascia);
              const count=Math.ceil(Math.hypot(w/2,rise)/2.8);
              for(let i=0;i<=count;i++){
                const u=i/count,x=side*w/2*u,y=h+rise*(1-u)-1.4;
                features.push(orb(x,y,thickness-.15,1.15,1.15,1.3));
                icingSections.push(ellipse(x,y,1.15,1.15));
              }
            }
          }
        }
        // Broad corner boards and staggered masonry below the windows give
        // every elevation a finished, readable form without microtexture.
        for(const side of [-1,1]){
          const corner=rectangle(side*(w/2-.8),h*.47,1.6,h*.94);
          features.push(extrude(corner,1.1,thickness-.05));
          if(confection){
            icingSections.push(corner);
            for(let y=2.6;y<h-1;y+=4)candySections.push(rectangle(side*(w/2-.8),y,1.6,1.5));
          }
        }
        if(!confection)for(let row=0;row<3;row++)for(let x=-w/2+2+(row%2)*3;x<w/2-2;x+=6) {
          if(a.front&&Math.abs(x)<w*.15)continue;
          recesses.push(extrude(rectangle(x,3+row*3,3.6,.65),.8,thickness-.35));
        }
        if(a.chimney) {
          const cw=a.chimneyWidth,cx=a.chimneyX,top=a.chimneyTop;
          features.push(extrude(rectangle(cx,(h+top)/2,cw,top-h),3.2,thickness-.05));
          features.push(extrude(rectangle(cx,top-1,cw,2),4.1,thickness-.05));
          for(let y=h+4;y<top-2;y+=3.2)surfaceCuts.push(extrude(rectangle(cx,y,cw-.9,.7),10,thickness+2.5));
          surfaceCuts.push(extrude(rectangle(cx,top-.5,cw-2,1),10,thickness+3));
        }
      } else if(part.roof) {
        const {side,slope,depth,eave}=part.roof,b=part.localBounds;
        // Overlapping scalloped shingle courses remain exposed at the eaves.
        const tile=Math.max(4,Math.min(6,depth/5));
        for(let x=b.min[0]+2;x<b.max[0];x+=4.2)for(let y=-depth/2-3;y<depth/2+4;y+=tile) {
          const offset=(Math.round((x-b.min[0])/4.2)%2)*tile/2;
          features.push(extrude(ellipse(x,y+offset,2.8,tile*.54),.65,thickness-.05));
        }
        // A single supported snow blanket, with rounded drifts and scalloped
        // edges. It is real printable geometry, clipped at the roof ridge.
        features.push(orb(slope*(side<0?.65:.35),0,thickness-.3,slope*.48,depth*.66+3,3.6));
        const edge=slope*(side<0?.28:.72);
        const drifts=[[-.42,1.08,1.5],[-.17,.82,1.9],[.06,1.27,1.3],[.31,.92,1.65],[.48,.72,1.2]];
        for(const [fraction,size,height] of drifts)features.push(orb(edge+(fraction>.1?1:-.6),depth*fraction,thickness-.35,3.8*size,depth*.18*size+1,height));
        // Raised eave bead prevents a thin knife edge and catches side light.
        features.push(extrude(rectangle(side<0?-eave+1:slope+eave-1,0,1.6,depth+7),1,thickness-.05));
      } else if(part.kind==='snow-base') {
        for(const x of [-W*.43,0,W*.43])features.push(orb(x,layout.baseDepth*.49,thickness-.45,W*.075,2.3,1.7));
      } else if(part.kind==='deer') {
          for(const [a,b,w0,w1] of part.antlers){
            const root=orb(a[0],a[1],thickness-.3,w0/2,w0/2,Math.min(1.6,w0*.6));
            const tip=orb(b[0],b[1],thickness-.3,w1/2,w1/2,Math.min(1.6,w1*.6));
            features.push(t(Manifold.hull([root,tip])));
          }
          features.push(orb(-W*.023,W*.243,thickness-.4,W*.13,W*.072,W*.055));
          features.push(orb(-W*.087,W*.19,thickness-.3,W*.047,W*.076,W*.039));
          features.push(orb(W*.063,W*.277,thickness-.3,W*.047,W*.088,W*.038));
          features.push(orb(W*.091,W*.35,thickness-.3,W*.036,W*.083,W*.035));
          features.push(orb(W*.127,W*.408,thickness-.3,W*.046,W*.065,W*.042));
          features.push(orb(W*.181,W*.379,thickness+W*.018,W*.041,W*.024,W*.026));
          features.push(orb(W*.207,W*.385,thickness+W*.023,W*.015,W*.016,W*.026));
          for(const x of [-W*.085,W*.06]) {
            features.push(orb(x,W*.018,thickness+.1,W*.03,W*.017,2.3));
            recesses.push(extrude(rectangle(x,W*.013,.8,W*.02),20,thickness+1.2));
          }
          features.push(orb(W*.145,W*.427,thickness+W*.012,W*.016,W*.012,W*.021));
          recesses.push(extrude(ellipse(W*.149,W*.423,1.05,1.05),20,thickness+W*.023));
          recesses.push(extrude(polygon([[W*.102,W*.446],[W*.053,W*.477],[W*.073,W*.445]]),20,thickness-.6));
          recesses.push(extrude(polygon([[W*.151,W*.445],[W*.181,W*.463],[W*.171,W*.441]].reverse()),20,thickness-.6));
          recesses.push(extrude(rectangle(W*.182,W*.368,W*.02,.8),20,thickness+W*.029));
        } else if(part.kind==='sleigh-side') {
        features.push(orb(-W*.01,W*.175,thickness-.5,W*.17,W*.085,3.2));
        features.push(orb(-W*.135,W*.235,thickness-.1,W*.025,W*.027,2));
        for(let x=-W*.13;x<W*.12;x+=W*.045)recesses.push(extrude(rectangle(x,W*.158,.8,W*.08),2,thickness+1.5));
      } else if(part.kind==='sleigh-end') {
        const {height,inside,seatLocal}=part.basket;
        features.push(extrude(rectangle(0,seatLocal-1,inside,2),thickness+3));
        features.push(orb(0,height-1,thickness-.1,inside*.56,2,2.1));
      } else if(part.present) {
        const {width,depth,height}=part.present,ribbon=Math.max(1.2,width*.17);
        features.push(extrude(rectangle(0,0,ribbon,depth),.85,height-.05),extrude(rectangle(0,0,width,ribbon),.85,height-.05));
        for(const side of [-1,1]) {
          features.push(orb(side*width*.19,0,height+.6,width*.25,depth*.24,1.4));
          surfaceCuts.push(extrude(ellipse(side*width*.22,.2,width*.13,depth*.10),10,height+1));
        }
        features.push(orb(0,0,height+1.0,1.1,1.2,1.0));
      } else if(part.kind==='tree') {
        const b=part.localBounds;
        for(let level=0;level<3;level++)features.push(orb(0,b.max[1]*(.28+level*.23),thickness-.2,(b.max[0]-b.min[0])*(.48-level*.08),3,2.2));
      }
      if(part.architecture) {
        // Cut the backed glazing first, then bridge the mullions across it.
        // No sealed cavities or disconnected first-layer decorative islands.
        if(recesses.length)solid=t(solid.subtract(union(recesses)));
        recesses.length=0;
        const {w,h,rise,chimney,chimneyX,chimneyWidth,chimneyTop}=part.architecture;
        const envelope=[rectangle(0,h/2,w,h)];
        if(rise)envelope.push(polygon([[-w/2,h],[w/2,h],[0,h+rise]]));
        if(chimney)envelope.push(rectangle(chimneyX,(h+chimneyTop)/2,chimneyWidth,chimneyTop-h));
        const clip=extrude(t(CrossSection.union(envelope)),25);
        solid=union([solid,t(union(features).intersect(clip))]);
      } else if(features.length)solid=union([solid,...features]);
      // Every sculpted part has its complete backed footprint. Clipping keeps
      // all relief inside the pure layout's packing and assembly envelope.
      if(features.length)solid=t(solid.intersect(extrude(outline,Math.max(25,thickness+W*.1))));
      if(recesses.length)solid=t(solid.subtract(union(recesses)));
      if(surfaceCuts.length)solid=t(solid.subtract(union(surfaceCuts)));
      if(part.cuts.length)solid=t(solid.subtract(extrude(t(CrossSection.union(part.cuts.map(polygon))),Math.max(30,thickness+W*.1),-.1)));
      if(part.roof) {
        // Ellipsoid/shingle intersections can leave sub-micron enclosed
        // cavities. Fill only numerical remnants, preserving real components.
        const components=solid.decompose().map(t);
        solid=t(Manifold.compose(components.filter(component=>Math.abs(component.volume())>.001)));
      }
      if(part.kind==='deer') {
        deerNose=t(solid.intersect(orb(W*.207,W*.385,thickness+W*.023,W*.015,W*.016,W*.026)));
        solid=t(solid.subtract(deerNose));
        // The material cut can leave zero-volume coincident faces at the lip.
        // Preserve every real component; discard only numerical remnants.
        const components=solid.decompose().map(t);
        solid=t(Manifold.compose(components.filter(component=>Math.abs(component.volume())>1e-8)));
      }
      if(confection){
        // Full-depth material masks give every icing/candy region a backed root.
        // The actual panel is partitioned, with no coincident colored skins.
        if(candySections.length){
          candy=t(solid.intersect(extrude(t(CrossSection.union(candySections)),30)));
          solid=t(solid.subtract(candy));
        }
        if(icingSections.length){
          icing=t(solid.intersect(extrude(t(CrossSection.union(icingSections)),30)));
          solid=t(solid.subtract(icing));
        }
      }
      let sign=null;
      if(part===layout.parts[0]&&p.model_kind!=='fit'&&p.name?.trim()) {
        if(!font&&p.font!=='block')throw new Error('The sign font is not loaded. Choose a listed font or try again.');
        if(!font&&unsupportedBlockChars(p.name).length)throw new Error('The sign contains characters unavailable in the built-in font. Choose another font.');
        const raw=t(font?fontText(CrossSection,font,p.name):blockText(CrossSection,p.name));
        // Reserve an uninterrupted band in front of the ACTUAL mounting cuts.
        // Never trim letters against slots: unreadable bands get a field error.
        const frontEdge=-layout.baseDepth/2,slotEdge=Math.min(...part.cuts.flat().map(point=>point[1]));
        const signHeight=Math.min(6,layout.baseDepth*.13,slotEdge-frontEdge-.4);
        if(signHeight<3)throw new Error('The sign is too small to print clearly. Increase the scene width or reduce the panel thickness.');
        const writing=t(fitCrossSection(raw,{maxWidth:W*.8,maxHeight:signHeight,centerY:(frontEdge+slotEdge)/2}));
        const b=writing.bounds();
        if(b.max[1]-b.min[1]<3)throw new Error('The sign is too small to print clearly. Shorten it or increase the scene width.');
        sign=extrude(writing,.6,thickness-.6);solid=t(solid.subtract(sign));
      }
      const place=shape=>{
        const printable=part.mirrorX?t(shape.scale([-1,1,1])):shape;
        return presentation?t(t(printable.rotate(part.rotation)).translate(part.translation)):t(t(printable.rotate(part.printRotation)).translate(part.print));
      };
      const colors={main:p.main_color,detail:p.detail_color,snow:p.snow_color||'#f4f0e6',accent:p.accent_color||'#a72e3b'};
      solids.push({name:part.name,color:colors[part.color],solid:place(solid).translate([0,0,0])});
      if(icing&&!icing.isEmpty())solids.push({name:`${part.name} icing`,color:colors.snow,solid:place(icing).translate([0,0,0])});
      if(candy&&!candy.isEmpty())solids.push({name:`${part.name} candy`,color:colors.accent,solid:place(candy).translate([0,0,0])});
      if(deerNose)solids.push({name:'Reindeer nose',color:colors.accent,solid:place(deerNose).translate([0,0,0])});
      if(sign)solids.push({name:'Name sign',color:p.sign_color,solid:place(sign).translate([0,0,0])});
    }
    success=true;
    return {solids,title:p.model_kind==='fit'?'Winter scene fit sample':'Winter scene kit',filenameBase:`winter-scene-kit-${p.model_kind==='fit'?'fit':p.scene}`,
      warnings:[p.model_kind==='fit'?'Only the matching 6 mm scene-key and slot sample is included.':'Every scene piece is included in the print layout. Print backed pieces relief-up and gifts upright, bows up. Window mullions bridge short recesses; inspect the slicer preview before printing. Supports are not designed into these orientations.',
        'Print the fit sample first. Physical fit, strength and removal remain unverified; do not force a tight tab.',
        ...(p.model_kind==='fit'?[]:p.scene==='reindeer-sleigh'?['Seat the deer and both high-sided runner panels in the base slots. Glue the transverse basket walls between the sides with their ledges inward, then rest and glue the floor on those ledges. The two wrapped presents rest on the floor. Print gifts upright, bows up. Small amounts of craft adhesive are required for the basket.']:['Seat the front/back gables and both side walls in the base slots. The chimney is integral to the back gable. Lower the two roof panels onto the inclined gable keys; the chimney fits the open rear roof notch. Optional craft adhesive secures the wall corners and roof after checking the fit.'])]};
  } finally {if(!success)solids.forEach(s=>s.solid.delete());temps.reverse().forEach(o=>o.delete());}
}
