const rect=(x,y,w,h)=>[[x-w/2,y-h/2],[x+w/2,y-h/2],[x+w/2,y+h/2],[x-w/2,y+h/2]];
const roundedBoard=(w,h,r)=>Array.from({length:4},(_,corner)=>{
  const angle=corner*Math.PI/2,cx=(corner===0||corner===3?1:-1)*(w/2-r),cy=(corner<2?1:-1)*(h/2-r);
  return Array.from({length:13},(_,i)=>[cx+r*Math.cos(angle+i*Math.PI/24),h/2+cy+r*Math.sin(angle+i*Math.PI/24)]);
}).flat();
export function countdownLayout(p) {
  const size=p.tile_size_mm,gap=p.slot_clearance_mm,rail=1.6,days=Number(p.days);
  const pitchX=size+gap+4,pitchY=size+gap+7;
  const rowCounts=p.style==='tree'?(days===12?[1,2,4,5]:days===25?[1,3,5,7,9]:[2,4,5,6,7]).reverse():Array.from({length:Math.ceil(days/5)},(_,i)=>Math.min(5,days-i*5));
  const slots=[];
  for(const [row,count]of rowCounts.entries())for(let column=0;column<count;column++)slots.push({day:slots.length+1,x:(column-(count-1)/2)*pitchX,y:30+row*pitchY});
  const rowWidth=n=>(n-1)*pitchX+size+gap+2*rail+4;
  const requiredWidth=Math.max(...rowCounts.map(rowWidth));
  const topY=30+(rowCounts.length-1)*pitchY;
  let outline;
  if(p.style==='tree') {
    outline=[rect(0,10,p.width_mm,20),rect(0,22,16,8)];
    for(const [row,count]of rowCounts.entries())outline.push(rect(0,30+row*pitchY,rowWidth(count),pitchY+2));
    const topWidth=rowWidth(rowCounts.at(-1));
    outline.push([[-topWidth/2,topY],[topWidth/2,topY],[0,topY+size/2+16]]);
  }else outline=[roundedBoard(p.width_mm,topY+size/2+6,4)];
  // The rounded crown remains part of the board's planar print footprint.
  const crestY=topY+size/2+(p.style==='tree'?11:11.5),crestRadius=p.style==='tree'?5:6;
  outline.push(Array.from({length:48},(_,i)=>[crestRadius*Math.cos(2*Math.PI*i/48),crestY+crestRadius*Math.sin(2*Math.PI*i/48)]));
  outline.push(rect(0,-1.5,20,3));
  const thickness=4,floor=3,tileThickness=2.4,markerThickness=1;
  const slotRoof=floor+tileThickness+markerThickness+gap;
  const parts=[];
  const add=(name,type,size,min=[-size[0]/2,-size[1]/2],extra={})=>parts.push({name,type,size,min,...extra});
  const points=outline.flat(),boardMin=[Math.min(...points.map(v=>v[0])),Math.min(...points.map(v=>v[1]))],boardMax=[Math.max(...points.map(v=>v[0])),Math.max(...points.map(v=>v[1]))];
  if(p.model_kind==='fit') {
    const couponWidth=size+gap+2*rail+6,couponHeight=size+10;
    add('Track coupon','coupon',[couponWidth,couponHeight]);
    add('Sample tile','tile',[size,size],undefined,{day:-1});
    add('Day marker','marker',[size,size+4],[-size/2,-size/2]);
  }else {
    if(p.model_kind!=='tiles') {
      add('Countdown display','body',boardMax.map((v,i)=>v-boardMin[i]),boardMin);
      add('Stand','stand',[p.width_mm*0.65,34]);
    }
    if(p.model_kind!=='body') {
      for(let day=1;day<=p.days;day++)add(`Day ${day} tile`,'tile',[size,size],undefined,{day});
      add('Christmas tile','tile',[size,size],undefined,{day:0});
      add('Day marker','marker',[size,size+4],[-size/2,-size/2]);
    }
  }
  // Maximal free rectangles: subtract each occupied rectangle from every free
  // region, prune contained regions, then choose the best short-side fit.
  let free=[{x:0,y:0,w:216,h:216}],fits=true;
  for(const part of [...parts].sort((a,b)=>b.size[0]*b.size[1]-a.size[0]*a.size[1])) {
    const w=part.size[0]+3,h=part.size[1]+3;
    const candidates=free.filter(r=>r.w>=w&&r.h>=h).sort((a,b)=>a.y-b.y||a.x-b.x||a.w*a.h-b.w*b.h);
    if(!candidates.length){fits=false;part.box=[0,0];continue;}
    const {x,y}=candidates[0];part.box=[x,y];
    const next=[];
    for(const r of free) {
      if(x>=r.x+r.w||x+w<=r.x||y>=r.y+r.h||y+h<=r.y){next.push(r);continue;}
      if(x>r.x)next.push({...r,w:x-r.x});
      if(x+w<r.x+r.w)next.push({...r,x:x+w,w:r.x+r.w-x-w});
      if(y>r.y)next.push({...r,h:y-r.y});
      if(y+h<r.y+r.h)next.push({...r,y:y+h,h:r.y+r.h-y-h});
    }
    free=next.filter((a,i)=>!next.some((b,j)=>i!==j&&a.x>=b.x&&a.y>=b.y&&a.x+a.w<=b.x+b.w&&a.y+a.h<=b.y+b.h&&(a.x!==b.x||a.y!==b.y||a.w!==b.w||a.h!==b.h||j<i)));
  }
  return {parts,slots,outline,requiredWidth,fits,thickness,floor,tileThickness,markerThickness,slotRoof,rail,crestY,
    mantelHeight:topY+size/2+6,slotSize:size+gap,releaseLift:1.2,pocketHeadroom:1.5,clipCapture:1,
    tileZ:floor+gap/3,markerZ:floor+tileThickness+2*gap/3};
}
