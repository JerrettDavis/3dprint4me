// Pure scene inventory, architectural dimensions and rigid print/assembly transforms.
const rect=(x,y,w,h)=>[[x-w/2,y-h/2],[x+w/2,y-h/2],[x+w/2,y+h/2],[x-w/2,y+h/2]];
const ellipse=(x,y,rx,ry,n=40)=>Array.from({length:n},(_,i)=>[x+rx*Math.cos(i*2*Math.PI/n),y+ry*Math.sin(i*2*Math.PI/n)]);
const roundedBase=(w,h)=>{const r=w*.045;return [[w/2-r,h/2-r,0],[-w/2+r,h/2-r,90],[-w/2+r,-h/2+r,180],[w/2-r,-h/2+r,270]].flatMap(([x,y,start])=>Array.from({length:9},(_,i)=>[x+r*Math.cos((start+i*90/8)*Math.PI/180),y+r*Math.sin((start+i*90/8)*Math.PI/180)]));};
const beam=(a,b,width)=>{const dx=b[0]-a[0],dy=b[1]-a[1],l=Math.hypot(dx,dy),x=-dy/l*width/2,y=dx/l*width/2;return [[a[0]-x,a[1]-y],[b[0]-x,b[1]-y],[b[0]+x,b[1]+y],[a[0]+x,a[1]+y]];};
// Tapered round-ended sweeps retain a broad, printable backed silhouette.
const roundedBeam=(a,b,startWidth,endWidth=startWidth)=>{
  const angle=Math.atan2(b[1]-a[1],b[0]-a[0]);
  return [...Array.from({length:13},(_,i)=>[a[0]+startWidth/2*Math.cos(angle+Math.PI/2+i*Math.PI/12),a[1]+startWidth/2*Math.sin(angle+Math.PI/2+i*Math.PI/12)]),
    ...Array.from({length:13},(_,i)=>[b[0]+endWidth/2*Math.cos(angle-Math.PI/2+i*Math.PI/12),b[1]+endWidth/2*Math.sin(angle-Math.PI/2+i*Math.PI/12)])];
};
const bounds=polys=>{const points=polys.flat();return {min:[0,1].map(i=>Math.min(...points.map(v=>v[i]))),max:[0,1].map(i=>Math.max(...points.map(v=>v[i])))};};

// MaxRects packing includes EVERY physical piece. Relief is clipped to these XY
// envelopes. Rotations are around Z only, so the backed faces stay on the bed.
function packAttempt(parts,orderMode,scoreMode) {
  let free=[{x:0,y:0,w:216,h:216}],maxX=0,maxY=0;
  const rank=part=>{const b=part.localBounds,w=b.max[0]-b.min[0],h=b.max[1]-b.min[1];return orderMode===0?Math.max(w,h):orderMode===1?w*h:orderMode===2?w+h:Math.min(w,h);};
  for(const part of [...parts].sort((a,b)=>rank(b)-rank(a))) {
    const b=part.localBounds,w=b.max[0]-b.min[0]+2,h=b.max[1]-b.min[1]+2;
    let best=null;
    for(const f of free)for(const turn of [false,true]) {
      const pw=turn?h:w,ph=turn?w:h;
      if(pw<=f.w+1e-8&&ph<=f.h+1e-8) {
        const short=Math.min(f.w-pw,f.h-ph),long=Math.max(f.w-pw,f.h-ph);
        const score=scoreMode===0?short*1000+long:scoreMode===1?long*1000+short:scoreMode===2?f.w*f.h-pw*ph:(f.y+ph)*1000+f.x;
        if(!best||score<best.score)best={x:f.x,y:f.y,w:pw,h:ph,turn,score};
      }
    }
    if(!best){part.print=[0,0,0];return [217,217];}
    part.printRotation=best.turn?[0,0,90]:[0,0,0];
    part.print=[best.x+(best.turn?b.max[1]:-b.min[0]),best.y-(best.turn?b.min[0]:b.min[1]),0];
    maxX=Math.max(maxX,best.x+best.w-2);maxY=Math.max(maxY,best.y+best.h-2);
    const next=[];
    for(const f of free) {
      if(best.x>=f.x+f.w||best.x+best.w<=f.x||best.y>=f.y+f.h||best.y+best.h<=f.y){next.push(f);continue;}
      if(best.x>f.x)next.push({...f,w:best.x-f.x});
      if(best.x+best.w<f.x+f.w)next.push({...f,x:best.x+best.w,w:f.x+f.w-best.x-best.w});
      if(best.y>f.y)next.push({...f,h:best.y-f.y});
      if(best.y+best.h<f.y+f.h)next.push({...f,y:best.y+best.h,h:f.y+f.h-best.y-best.h});
    }
    free=next.filter((f,i)=>!next.some((g,j)=>i!==j&&f.x>=g.x&&f.y>=g.y&&f.x+f.w<=g.x+g.w&&f.y+f.h<=g.y+g.h&&(f.w*f.h<g.w*g.h||i>j)));
  }
  return [maxX,maxY];
}
function pack(parts) {
  for(const order of [1,0,2,3])for(const score of [0,1,2,3]) {
    const result=packAttempt(parts,order,score);
    if(result.every(v=>v<=216))return result;
  }
  return [217,217];
}

export function sceneKitLayout(p) {
  const parts=[],mates=[],t=p.thickness_mm,c=p.slot_clearance_mm,W=p.width_mm;
  const add=(name,polygons,rotation=[0,0,0],translation=[0,0,0],color='main')=>{
    const part={name,polygons,cuts:[],rotation,translation,color};parts.push(part);return part;
  };
  const baseWidth=p.model_kind==='fit'?28:W,baseDepth=p.model_kind==='fit'?20:W*0.36;
  const base=add(p.model_kind==='fit'?'Slot coupon':'Scene base',[p.model_kind==='fit'?rect(0,0,baseWidth,baseDepth):roundedBase(baseWidth,baseDepth)],[0,0,0],[0,0,0],p.model_kind==='fit'?'main':'snow');
  if(p.model_kind!=='fit')base.kind='snow-base';
  const mate=(name,tabWidth,owner,slotOwner,x,y,engagement=t,vertical=false)=>{
    slotOwner.cuts.push(rect(x,y,vertical?t+c:tabWidth+c,vertical?tabWidth+c:t+c));
    mates.push({name,tabOwner:owner.name,slotOwner:slotOwner.name,tab:[tabWidth,t],slot:[tabWidth+c,t+c],engagement});
  };
  const mount=(part,x,y,tabXs,tabWidth=6,side=false)=>{
    for(const tx of tabXs){part.polygons.push(rect(tx,-t/2,tabWidth,t));mate(`${part.name} foot ${tx}`,tabWidth,part,base,side?x:x+tx,side?y+tx:y,t,side);}
  };
  const upright=(name,polys,x,y,color='main')=>add(name,polys,[90,0,0],[x,y+t/2,t],color);
  const house=(prefix,x,w,depth,h,rise)=>{
    const slope=Math.hypot(w/2,rise),angle=Math.atan2(rise,w/2)*180/Math.PI;
    const tabWidth=6,gables=[];
    const chimneyWidth=Math.max(5,w*.14),chimneyX=w*.27,chimneyTop=h+rise+Math.max(5,w*.14);
    for(const [suffix,y] of [['front',-depth/2],['back',depth/2]]) {
      const back=suffix==='back';
      const gable=add(`${prefix} ${suffix} gable`,[rect(0,h/2,w,h),[[-w/2,h],[w/2,h],[0,h+rise]]],back?[90,0,180]:[90,0,0],[x,y,t]);
      // Back's local X is mirrored; paired symmetric base keys are unchanged.
      mount(gable,x,y+(back?t/2:-t/2),[-w*.27,w*.27],6);
      gable.architecture={w,h,rise,front:!back,chimney:back,chimneyX,chimneyWidth,chimneyTop};
      if(back)gable.polygons.push(rect(chimneyX,(h+chimneyTop)/2,chimneyWidth,chimneyTop-h));
      for(const side of [-1,1]) {
        const tangent=[Math.cos(angle*Math.PI/180),-side*Math.sin(angle*Math.PI/180)],normal=[side*Math.sin(angle*Math.PI/180),Math.cos(angle*Math.PI/180)],center=[side*w/4,h+rise/2];
        gable.polygons.push([[-tabWidth/2,-1],[tabWidth/2,-1],[tabWidth/2,t+.6],[-tabWidth/2,t+.6]].map(([a,b])=>[center[0]+tangent[0]*a+normal[0]*b,center[1]+tangent[1]*a+normal[1]*b]));
      }
      gables.push(gable);
    }
    for(const side of [-1,1]) {
      const wall=add(`${prefix} ${side<0?'left':'right'} side wall`,[rect(0,h/2,depth,h)],[90,0,side<0?-90:90],[x+side*(w/2-t),0,t]);
      wall.architecture={w:depth,h,rise:0,front:false};
      mount(wall,x+side*(w/2-t/2),0,[0],6,true);
    }
    const eave=Math.max(3,w*.09);
    for(const side of [-1,1]) {
      const roof=add(`${prefix} ${side<0?'left':'right'} roof`,[rect(slope/2+side*eave/2,0,slope+eave,depth+8)],[0,side<0?-angle:angle,0],[x+(side<0?-w/2:0),0,t+h+(side<0?0:rise)],'snow');
      roof.roof={side,slope,depth,eave};
      for(let i=0;i<gables.length;i++)mate(`${roof.name} ${i+1}`,tabWidth,gables[i],roof,slope/2,(i===0?-1:1)*(depth/2+t/2),t+.6);
      // The back-wall chimney passes through an open notch in the eave;
      // all other roof tabs stay identical to the matching fit sample.
      if(side<0) {
        const shift=(t+4)*Math.tan(angle*Math.PI/180);
        roof.cuts.push(rect((w/2-chimneyX)/Math.cos(angle*Math.PI/180)+shift/2,depth/2+3,(chimneyWidth+.4)/Math.cos(angle*Math.PI/180)+shift,6));
      }
    }
  };
  if(p.model_kind==='fit') {
    const panel=upright('Tab coupon',[rect(0,7,18,14)],0,0);mount(panel,0,0,[0],6);
  } else if(p.scene==='gingerbread-house') {
    house('House',0,W*.42,W*.24,W*.28,W*.19);
  } else if(p.scene==='winter-village') {
    for(const [i,x] of [-W*.31,0,W*.31].entries())house(`House ${i+1}`,x,W*.215,W*.115,W*(i===1?.225:.18),W*.105);
    for(const [i,x] of [-W*.43,W*.43].entries()) {
      const y=baseDepth*.39,height=W*.27,spread=W*.1;
      const tree=upright(`Tree ${i+1}`,[rect(0,3,4,6),[[-spread/2,5],[spread/2,5],[0,height*.7]],[[-spread*.44,height*.27],[spread*.44,height*.27],[0,height*.87]],[[-spread*.34,height*.5],[spread*.34,height*.5],[0,height]]],x,y,'detail');
      tree.kind='tree';mount(tree,x,y,[0],6);
    }
  } else {
    const x=-W*.27;
    const antlers=[
        [[.102,.451],[.077,.527],.025,.021],[[.077,.527],[.045,.59],.021,.014],
        [[.083,.509],[.035,.53],.019,.012],[[.064,.555],[.018,.57],.017,.011],
        [[.139,.45],[.178,.516],.025,.021],[[.178,.516],[.193,.572],.021,.014],
        [[.166,.497],[.213,.513],.019,.012],[[.184,.54],[.224,.55],.017,.011]
      ].map(([a,b,w0,w1])=>[a.map(v=>v*W),b.map(v=>v*W),w0*W,w1*W]);
      const deer=upright('Reindeer',[
        ellipse(-W*.023,W*.243,W*.132,W*.074),ellipse(-W*.087,W*.19,W*.049,W*.078),
        ellipse(W*.063,W*.277,W*.049,W*.091),
        [[W*.025,W*.265],[W*.055,W*.365],[W*.10,W*.445],[W*.143,W*.421],[W*.116,W*.323],[W*.103,W*.224]],
        ellipse(W*.127,W*.408,W*.048,W*.067),ellipse(W*.181,W*.379,W*.047,W*.026),
        [[W*.098,W*.439],[W*.035,W*.494],[W*.055,W*.45],[W*.095,W*.422]],
        [[W*.139,W*.441],[W*.194,W*.479],[W*.18,W*.437],[W*.15,W*.417]],
        [[-W*.13,W*.273],[-W*.18,W*.299],[-W*.165,W*.263],[-W*.13,W*.248]],
        [[-W*.112,W*.209],[-W*.068,W*.205],[-W*.082,W*.117],[-W*.071,W*.032],[-W*.099,W*.018],[-W*.113,W*.113]],
        [[W*.036,W*.225],[W*.074,W*.218],[W*.055,W*.109],[W*.073,W*.021],[W*.046,W*.016],[W*.032,W*.111]],
        ellipse(-W*.085,W*.018,W*.032,W*.018),ellipse(W*.06,W*.018,W*.032,W*.018),
        rect(-W*.085,W*.009,6,W*.018),rect(W*.06,W*.009,6,W*.018),
        ...antlers.map(args=>roundedBeam(...args))
      ].map(points=>{
        const area=points.reduce((sum,[x,y],i)=>{const next=points[(i+1)%points.length];return sum+x*next[1]-next[0]*y;},0);
        return area<0?points.slice().reverse():points;
      }),x,0);
      deer.kind='deer';deer.antlers=antlers;mount(deer,x,0,[-W*.085,W*.06],6);
    const sleighX=W*.24,runnerY=W*.062,seatHeight=W*.115,half=W*.165;
    for(const [suffix,y] of [['near',-runnerY],['far',runnerY]]) {
      const side=upright(`Sleigh ${suffix} side`,[
        ...(()=>{
          const points=[[-half,W*.014],[W*.13,W*.014],[W*.158,W*.035],
            ...Array.from({length:10},(_,i)=>{const angle=(-80+i*25)*Math.PI/180;return [W*(.17+.04*Math.cos(angle)),W*(.10+.04*Math.sin(angle))];})];
          return points.slice(1).map((point,i)=>roundedBeam(points[i],point,W*.028));
        })(),
        [[-half,W*.09],[-half,W*.25],[-W*.13,W*.265],[-W*.10,W*.24],[-W*.09,W*.20],[W*.08,W*.165],[W*.135,W*.19],[W*.145,W*.21],[W*.17,W*.20],[W*.17,W*.16],[W*.13,W*.095]].reverse(),
        beam([-W*.11,W*.025],[-W*.11,W*.15],W*.035),beam([W*.1,W*.025],[W*.1,W*.14],W*.035)
      ],sleighX,y,'accent');
      side.kind='sleigh-side';mount(side,sleighX,y,[-W*.115,W*.1],6);
      if(suffix==='far'){side.rotation=[90,0,180];side.translation=[sleighX,y-t/2,t];side.mirrorX=true;}
    }
    const inside=2*runnerY-t-.4;
    const seatMin=-half+t+.2,seatMax=W*.12-.2;
    add('Sleigh seat',[rect((seatMin+seatMax)/2,0,seatMax-seatMin,inside)],[0,0,0],[sleighX,0,t+seatHeight],'main');
    // Narrow transverse supports carry the seat and close the high-sided basket.
    for(const [suffix,sx] of [['back',-half],['front',W*.12]]) {
      const height=W*(suffix==='back'?.16:.105);
      const wall=add(`Sleigh ${suffix} basket wall`,[rect(0,height/2,inside,height)],suffix==='back'?[90,0,90]:[90,0,-90],[sleighX+sx+(suffix==='back'?0:t),0,t+W*.09],'accent');
      wall.kind='sleigh-end';wall.basket={height,inside,seatLocal:seatHeight-W*.09};
    }
    for(const [i,px] of [-W*.07,W*.035].entries()) {
      const width=W*(i===0?.08:.065),depth=inside*.74,height=W*(i===0?.095:.075);
      const gift=add(`Wrapped present ${i+1}`,[roundedBase(width,depth)],[0,0,0],[sleighX+px,0,2*t+seatHeight],'detail');
      gift.present={width,depth,height};
    }
  }
  for(const part of parts) {
    // Handedness belongs to the printable part itself. Packing measures that
    // same reflected footprint; assembly then uses rotations/translations only.
    part.localBounds=bounds(part.mirrorX?part.polygons.map(poly=>poly.map(([x,y])=>[-x,y])):part.polygons);
  }
  return {parts,mates,bounds:pack(parts),thickness:t,baseDepth};
}
