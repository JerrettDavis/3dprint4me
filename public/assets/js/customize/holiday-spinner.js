export function spinnerMechanics(p) {
  const wall=7.4,depth=8,z=2.8,headRadius=3,headDepth=2.25,neckRadius=1;
  const gap=p.clearance_mm+0.02,cavityRadius=headRadius+p.clearance_mm+0.03;
  const coupon=p.model_kind==='fit';
  const frameRadius=coupon?10+wall:p.size_mm*(p.silhouette==='star'?0.34:p.silhouette==='evergreen'?0.34:0.5);
  const parts=[{name:coupon?'Socket fit ring':'Outer frame',outer:frameRadius,inner:coupon?10:frameRadius-wall,frame:true}];
  if(!coupon)for(let i=0;i<p.ring_count;i++) {
    const outer=parts.at(-1).inner-gap;
    parts.push({name:`Ring ${i+1}`,outer,inner:outer-wall});
  }
  const centerRadius=parts.at(-1).inner-gap;
  parts.push({name:coupon?'Axle fit disk':'Center motif',outer:centerRadius,inner:0,center:true});
  const couples=parts.slice(1).map((part,i)=>({parent:i,child:i+1,axis:i%2===0?'x':'y',parentInner:parts[i].inner,childRadius:part.outer,headCenter:parts[i].inner+headDepth}));
  return {parts,couples,wall,depth,z,headRadius,headDepth,neckRadius,gap,cavityRadius,centerRadius,coupon,
    bottomRetention:headRadius-Math.sqrt(cavityRadius**2-z**2),
    mouthRadius:Math.max(neckRadius+p.clearance_mm+0.03,Math.sqrt(Math.max(0,cavityRadius**2-headDepth**2)))};
}
