// Inspection poses use rigid placement of the exact generated colored parts.
// They cannot add advertising-only geometry or change a customer's model file.
export function productRenderPose(parts, pose) {
  if (!pose) return parts;
  const map = (part, transform) => ({...part, mesh:{...part.mesh, vertices:part.mesh.vertices.map(transform)}});
  if (pose === 'back') {
    const turned=parts.map(part=>map(part,([x,y,z])=>[-x,y,-z]));
    const floor=Math.min(...turned.flatMap(part=>part.mesh.vertices.map(v=>v[2])));
    return turned.map(part=>map(part,([x,y,z])=>[x,y,z-floor]));
  }
  if (pose === 'open-box') {
    const isLid=part=>/^(Lid|Name$|Gift bow$)/.test(part.name);
    const body=parts.filter(part=>!isLid(part)),lid=parts.filter(isLid);
    if (!body.length || !lid.length) throw new Error('The open-box pose needs both original box and lid parts.');
    const right=Math.max(...body.flatMap(part=>part.mesh.vertices.map(v=>v[0])));
    const left=Math.min(...lid.flatMap(part=>part.mesh.vertices.map(v=>v[0])));
    const floor=Math.min(...lid.flatMap(part=>part.mesh.vertices.map(v=>v[2])));
    return parts.map(part=>isLid(part)?map(part,([x,y,z])=>[x+right-left+10,y,z-floor]):part);
  }
  throw new Error('Unknown product inspection pose.');
}
