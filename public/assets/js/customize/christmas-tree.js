export function treeDimensions(p) {
  const topper=p.topper==='star'?12:0;
  const lightRadius=p.light_diameter_mm/2+0.5;
  const radius=p.diameter_mm/2,bodyHeight=p.height_mm-topper;
  const fluteDepth=p.style==='spiral'?.9:.16,flutes=p.style==='spiral'?5:10;
  return {height:p.height_mm,radius:p.diameter_mm/2,bodyHeight:p.height_mm-topper,
    topperHeight:topper,baseHeight:5,ribRadius:1.3,
    lightRadius,lightRoof:p.light_height_mm+lightRadius+2,lightOuterRadius:lightRadius+2,
    tierHeight:(bodyHeight-5)/p.tiers,
    maxTwist:(bodyHeight-5)*2/(radius*fluteDepth*flutes)*180/Math.PI};
}

// Every placement is shared by the rules, printed export, and assembled preview.
// A deterministic shelf layout includes the complete set or reports overflow.
export function treePartsLayout(p) {
  const d=treeDimensions(p),parts=[];
  const add=(name,w,h,assembly=[0,0,0],rotation=[0,0,0],extra={})=>parts.push({name,w,h,assembly,rotation,printRotation:[0,0,0],...extra});
  if(p.model_kind==='fit') {
    add('Peg fit sample',16,16);add('Socket fit sample',16,16);add('Star tab fit sample',12,14);
  } else if(p.style==='layered') {
    add('Base',2*d.radius,2*d.radius);
    for(let i=0;i<p.tiers;i++) {
      const radius=d.radius*(1-i/p.tiers*.86);
      const shoulderRadius=i===p.tiers-1?5.2:Math.max(5.2,d.radius*(1-(i+1)/p.tiers*.86)*.82);
      add(`Tier ${i+1}`,2*radius,2*radius,[0,0,d.baseHeight+i*d.tierHeight],[0,0,0],{radius,shoulderRadius,index:i});
    }
    if(p.topper==='star')add('Star topper',12,14.1,[0,1.2,d.height-6],[90,0,0],{min:[-6,-8.1]});
  } else {
    add('Base',2*d.radius,2*d.radius);add('Tree',2*d.radius,2*d.radius,[0,0,0],[0,0,0],{sameAs:'Base'});
    if(p.topper==='star')add('Star topper',12,14.1,[0,1.2,d.height-6],[90,0,0],{min:[-6,-8.1]});
  }
  let x=0,y=0,row=0,maxX=0;
  for(const part of parts) {
    if(part.sameAs) {part.print=[...parts.find(item=>item.name===part.sameAs).print];continue;}
    if(x>0&&x+part.w>216){x=0;y+=row+4;row=0;}
    const min=part.min??[-part.w/2,-part.h/2];
    part.print=[x-min[0],y-min[1],0];x+=part.w+4;row=Math.max(row,part.h);maxX=Math.max(maxX,x-4);
  }
  return {parts,bounds:[maxX,y+row]};
}
