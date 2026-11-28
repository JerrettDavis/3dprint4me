export function flexiLayout(p) {
  const wall=2,clearance=p.clearance_mm;
  // Matches the existing house captured-loop contract in skeleton/geometry.js.
  // Tests compare the options and final gaps; no scaling is applied to joints.
  const centerRadius=wall+clearance+0.8,radius=centerRadius+wall/2;
  const patch=2*radius+centerRadius+1.6,coupon=p.model_kind==='fit';
  const count=coupon?2:p.body_segments,start=coupon?0:p.attachment==='loop'?7:0;
  const span=coupon?16+patch:p.length_mm*(p.character==='snowman'?0.8:0.67)-start;
  const coreWidth=(span-(count-1)*patch)/count;
  // Snowball diameters need graduated longitudinal room as well as breadth.
  // Redistribute only free body space: the captured joints, full-size coupon,
  // complete span and minimum 6.5 mm section stay unchanged.
  const graduate=!coupon&&p.character==='snowman'&&count>=3?Math.max(0,coreWidth-6.5)*.6:0;
  const segments=Array.from({length:count},(_,i)=>{
    const offset=graduate*i*(count-i)/(count-1),width=coreWidth+graduate*(1-2*i/(count-1));
    const begin=start+i*(coreWidth+patch)+offset;
    return {start:begin,end:begin+width};
  });
  const joints=segments.slice(0,-1).map((seg,i)=>({a:[seg.end+0.8+radius,0],proximal:i,distal:i+1}));
  return {segments,joints,coreWidth,centerRadius,radius,jointOptions:{joint_wall_mm:wall,joint_clearance_mm:clearance},
    depth:4.8,beamDepth:centerRadius/Math.sqrt(2)+wall-0.4,coupon};
}
