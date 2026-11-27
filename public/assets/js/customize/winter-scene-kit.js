// Local XY outlines, cutouts and rigid assembled placements. No WASM or IO.
const rect=(x,y,w,h)=>[[x-w/2,y-h/2],[x+w/2,y-h/2],[x+w/2,y+h/2],[x-w/2,y+h/2]];
const circle=(x,y,r)=>Array.from({length:48},(_,i)=>[x+r*Math.cos(i*Math.PI/24),y+r*Math.sin(i*Math.PI/24)]);
const beam=(a,b,width)=>{const dx=b[0]-a[0],dy=b[1]-a[1],l=Math.hypot(dx,dy),x=-dy/l*width/2,y=dx/l*width/2;return [[a[0]-x,a[1]-y],[b[0]-x,b[1]-y],[b[0]+x,b[1]+y],[a[0]+x,a[1]+y]];};
const bounds=polys=>{const points=polys.flat();return {min:[0,1].map(i=>Math.min(...points.map(v=>v[i]))),max:[0,1].map(i=>Math.max(...points.map(v=>v[i])))};};

export function sceneKitLayout(p) {
  const parts=[],mates=[],t=p.thickness_mm,c=p.slot_clearance_mm,W=p.width_mm;
  const add=(name,polygons,rotation=[0,0,0],translation=[0,0,0],color='main')=>{
    const part={name,polygons,cuts:[],rotation,translation,color};parts.push(part);return part;
  };
  const baseWidth=p.model_kind==='fit'?28:W,baseDepth=p.model_kind==='fit'?20:W*0.34;
  const base=add(p.model_kind==='fit'?'Slot coupon':'Scene base',[rect(0,0,baseWidth,baseDepth)]);
  const mate=(name,tabWidth,owner,slotOwner,x,y,engagement=t)=>{
    slotOwner.cuts.push(rect(x,y,tabWidth+c,t+c));
    mates.push({name,tabOwner:owner.name,slotOwner:slotOwner.name,tab:[tabWidth,t],slot:[tabWidth+c,t+c],engagement});
  };
  const mount=(part,x,y,tabXs,tabWidth=8)=>{
    for(const tx of tabXs){part.polygons.push(rect(tx,-t/2,tabWidth,t));mate(`${part.name} foot ${tx}`,tabWidth,part,base,x+tx,y);}
  };
  const upright=(name,polys,x,y,color='main')=>add(name,polys,[90,0,0],[x,y+t/2,t],color);
  const house=(prefix,x,w,depth,h,rise)=>{
    const slope=Math.hypot(w/2,rise),angle=Math.atan2(rise,w/2)*180/Math.PI;
    const gables=[];
    for(const [suffix,y] of [['front',-depth*0.35],['back',depth*0.35]]) {
      const gable=upright(`${prefix} ${suffix} gable`,[rect(0,h/2,w,h),[[-w/2,h],[w/2,h],[0,h+rise]]],x,y);
      mount(gable,x,y,[-w*0.27,w*0.27],6);
      const window=Math.max(3,w*0.13);
      gable.cuts.push(rect(-w*0.23,h*0.53,window,window),rect(w*0.23,h*0.53,window,window));
      // Tabs project through the inclined roof along its outward normal.
      for(const side of [-1,1]) {
        const tangent=[Math.cos(angle*Math.PI/180),-side*Math.sin(angle*Math.PI/180)];
        const normal=[side*Math.sin(angle*Math.PI/180),Math.cos(angle*Math.PI/180)];
        const center=[side*w/4,h+rise/2];
        gable.polygons.push([[-4,-1],[4,-1],[4,t+2],[-4,t+2]].map(([a,b])=>[center[0]+tangent[0]*a+normal[0]*b,center[1]+tangent[1]*a+normal[1]*b]));
      }
      gables.push(gable);
    }
    for(const side of [-1,1]) {
      const roof=add(`${prefix} ${side<0?'left':'right'} roof`,[rect(slope/2+(side<0?-1:1),0,slope+2,depth+4)],
        [0,side<0?-angle:angle,0],[x+(side<0?-w/2:0),0,t+h+(side<0?0:rise)],'detail');
      for(let i=0;i<gables.length;i++) {
        const y=(i===0?-1:1)*depth*0.35;
        mate(`${roof.name} ${i+1}`,8,gables[i],roof,slope/2,y,t+2);
      }
    }
  };
  if(p.model_kind==='fit') {
    const panel=upright('Tab coupon',[rect(0,7,18,14)],0,0);
    mount(panel,0,0,[0]);
  } else if(p.scene==='gingerbread-house') {
    house('House',0,W*0.42,W*0.28,W*0.28,W*0.19);
  } else if(p.scene==='winter-village') {
    for(const [i,x] of [-W*0.32,0,W*0.32].entries())house(`House ${i+1}`,x,W*0.22,W*0.14,W*(i===1?0.25:0.2),W*0.12);
    for(const [i,x] of [-W*0.43,W*0.43].entries()) {
      const y=baseDepth*0.34,height=W*0.3,spread=W*0.11;
      const tree=upright(`Tree ${i+1}`,[rect(0,3,4,6),[[-spread/2,5],[spread/2,5],[0,height]]],x,y,'detail');
      mount(tree,x,y,[0],4);
    }
  } else {
    const x=-W*0.28;
    const deer=upright('Reindeer',[
      rect(0,W*0.2,W*0.26,W*0.11),
      beam([-W*0.085,0],[-W*0.085,W*0.2],Math.max(3,W*0.026)),
      beam([W*0.075,0],[W*0.075,W*0.2],Math.max(3,W*0.026)),
      beam([W*0.09,W*0.21],[W*0.15,W*0.34],W*0.055),
      circle(W*0.16,W*0.35,W*0.05),
      beam([W*0.14,W*0.38],[W*0.11,W*0.47],2.2),
      beam([W*0.12,W*0.43],[W*0.07,W*0.45],2.2),
      beam([W*0.14,W*0.38],[W*0.19,W*0.45],2.2),
      beam([W*0.17,W*0.42],[W*0.21,W*0.42],2.2)
    ],x,0);
    mount(deer,x,0,[-W*0.085,W*0.075],4);
    deer.cuts.push(circle(W*0.17,W*0.36,0.9));
    const sleighX=W*0.25,runnerY=W*0.06,seatHeight=12;
    const runners=[];
    for(const [suffix,y] of [['near',-runnerY],['far',runnerY]]) {
      const runner=upright(`Sleigh ${suffix} runner`,[
        [[-W*0.19,0],[W*0.15,0],[W*0.22,12],[W*0.21,18],[W*0.19,18],[W*0.18,12],[W*0.13,8],[-W*0.19,8]],
        rect(0,seatHeight+(t+1)/2,10,t+3),rect(0,10,10,5)
      ],sleighX,y,'detail');
      mount(runner,sleighX,y,[-W*0.12,W*0.1],6);
      runners.push(runner);
    }
    const seat=add('Sleigh seat',[rect(0,0,W*0.32,W*0.18)],[0,0,0],[sleighX,0,t+seatHeight],'main');
    for(let i=0;i<runners.length;i++)mate(`Seat ${i+1}`,10,runners[i],seat,0,i===0?-runnerY:runnerY,t+2);
  }
  // Shelf pack the complete inventory; do not omit parts to meet a bed size.
  let x=0,y=0,row=0,maxX=0;
  for(const part of parts) {
    const b=bounds(part.polygons),w=b.max[0]-b.min[0],h=b.max[1]-b.min[1];
    if(x>0&&x+w>216){x=0;y+=row+4;row=0;}
    part.print=[x-b.min[0],y-b.min[1],0];
    part.localBounds=b;
    x+=w+4;row=Math.max(row,h);maxX=Math.max(maxX,x-4);
  }
  return {parts,mates,bounds:[maxX,y+row],thickness:t,baseDepth};
}
