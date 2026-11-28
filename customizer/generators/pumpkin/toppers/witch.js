import { loft, tools } from './shapes.js';

export default function witch(wasm, t) {
  const { union, front, star } = tools(wasm, t);
  const { CrossSection } = wasm;
  const brim = loft(wasm, [[0,25.5,17.9],[0,26,18],[0,27.2,18],[0,28.5,15.5],[0,30.5,10]], t, { ripple: 0.025, waves: 3 });
  const cone = loft(wasm, [[0,28,10.8],[0,34,10],[0,40,8.3],[0.8,47,6.2],[2.5,53,4.2],[5,57,2.8,25],[8,59,1.6,60],[11,59,0.3,100]], t, { ripple: 0.025, waves: 7 });
  const band = loft(wasm, [[0,30,11.2],[0,34.2,10.6],[0,35,10.2]], t);
  const outer = t(CrossSection.square([7,5], true));
  const inner = t(CrossSection.square([4.5,2.6], true));
  const frame = t(t(outer.subtract(inner)).add(t(CrossSection.square([1,5], true))));
  const buckle = front(frame, 1.5, -9.5, 32.8);
  const accent = front(star(2.6, 1.25), 1.1, -7.1, 42);
  // Keep the crown smooth; the buckle bar shares the frame plane and depth.
  return union([brim, cone, band, buckle, accent]);
}
