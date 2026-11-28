// Pure dimensions shared by browser rules, server provenance and the builder.
export function giftBoxOutline(p) {
  const w=p.inner_width_mm,l=p.inner_length_mm;
  const polygons=[[[-w/2,-l/2],[w/2,-l/2],[w/2,l/2],[-w/2,l/2]]];
  if(p.shape==='evergreen') for(const [spread,y,top] of [[0.62,-0.45,0.35],[0.57,-0.05,0.58],[0.5,0.3,0.8]]) {
    polygons.push([[-w*spread,l*y],[w*spread,l*y],[0,l*top]]);
  }
  if(p.shape==='stocking') {
    // Keep the guaranteed rectangle; a generous rounded toe and smaller heel
    // make the surrounding storage silhouette read as a sock, not a crossbar.
    for(const [x,y,rx,ry] of [[w*.50,-l*.28,w*.36,l*.22],[-w*.46,-l*.30,w*.10,l*.18]])
      polygons.push(Array.from({length:64},(_,i)=>{const a=i*Math.PI/32;return [x+rx*Math.cos(a),y+ry*Math.sin(a)];}));
    polygons.push([[-w*.54,l*.30],[w*.54,l*.30],[w*.54,l*.52],[-w*.54,l*.52]]);
  }

  return polygons;
}

export function giftBoxDimensions(p) {
  const points=giftBoxOutline(p).flat(),wall=p.wall_mm;
  const relief=p.model_kind==='fit'?0:0.8;
  const min=[0,1].map(i=>Math.min(...points.map(v=>v[i]))-wall-relief);
  const max=[0,1].map(i=>Math.max(...points.map(v=>v[i]))+wall+relief);
  const outer=max.map((v,i)=>v-min[i]);
  return {cavity:[p.inner_width_mm,p.inner_length_mm,p.inner_height_mm],floor:2,
    bodyHeight:p.inner_height_mm+2,skirtHeight:4,wall,clearance:p.lid_clearance_mm,
    min,max,outer,lidX:outer[0]+4,layout:[outer[0]*2+4,outer[1]+(p.model_kind==='fit'?0:30)],
    card:[54.6,86.2,0.8]};
}
