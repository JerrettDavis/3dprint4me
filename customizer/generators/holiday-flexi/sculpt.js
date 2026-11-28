// Closed analytic relief meshes: the back stays on z=0; the face is a genuine
// curved surface rather than a stack of planar color plates. Units are mm.
export function sculptedDome(s,{x,y,rx,ry,height,angle=0,power=2,surface=()=>0}) {
  const {Manifold,Mesh}=s.wasm,N=64,R=14,vertices=[],triangles=[];
  const a=angle*Math.PI/180,c=Math.cos(a),d=Math.sin(a),base=Math.min(1.2,height*.25);
  const point=(u,v,z)=>vertices.push(x+u*c-v*d,y+u*d+v*c,z);
  point(0,0,height+surface(0,0));
  for(let j=1;j<=R;j++) {
    const theta=j/R*Math.PI/2,r=Math.sin(theta);
    for(let i=0;i<N;i++) {
      const phi=2*Math.PI*i/N,cu=Math.cos(phi),sv=Math.sin(phi);
      const u=r*Math.sign(cu)*Math.abs(cu)**(2/power),v=r*Math.sign(sv)*Math.abs(sv)**(2/power);
      point(u*rx,v*ry,base+(height-base)*Math.cos(theta)+surface(u,v)*(1-r*r));
      const k=1+(j-1)*N+i,next=1+(j-1)*N+(i+1)%N;
      if(j===1)triangles.push(0,k,next);
      else {const prev=k-N,pnext=next-N;triangles.push(prev,k,pnext,pnext,k,next);}
    }
  }
  const floor=vertices.length/3;
  for(let i=0;i<N;i++){const k=1+(R-1)*N+i;vertices.push(vertices[k*3],vertices[k*3+1],0);}
  const center=vertices.length/3;point(0,0,0);
  for(let i=0;i<N;i++) {
    const k=1+(R-1)*N+i,next=1+(R-1)*N+(i+1)%N,b=floor+i,bn=floor+(i+1)%N;
    triangles.push(k,b,next,next,b,bn,center,bn,b);
  }
  const mesh=new Mesh({numProp:3,vertProperties:new Float32Array(vertices),triVerts:new Uint32Array(triangles)});
  try{return s.t(Manifold.ofMesh(mesh));}finally{mesh.delete?.();}
}
