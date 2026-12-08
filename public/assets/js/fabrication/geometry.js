// Small planar geometry helpers for fabrication design checks. Millimetres. No imports.

/** Distance from point p to segment a-b. */
export function pointSegmentDistance(p, a, b) {
  const dx = b[0] - a[0], dy = b[1] - a[1];
  const len2 = dx * dx + dy * dy;
  const t = len2 === 0 ? 0 : Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / len2));
  return Math.hypot(p[0] - (a[0] + t * dx), p[1] - (a[1] + t * dy));
}

/** Even-odd point-in-polygon test. */
export function pointInPolygon(p, polygon) {
  let inside = false;
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    const [xi, yi] = polygon[i], [xj, yj] = polygon[j];
    if (((yi > p[1]) !== (yj > p[1])) && p[0] < ((xj - xi) * (p[1] - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}

/**
 * Smallest distance from point p to the filled polygon: 0 when p is inside, otherwise the distance
 * to the nearest edge. Checking only the vertices is not enough: a long edge can pass close to p
 * while every corner is far away.
 */
export function pointPolygonDistance(p, polygon) {
  if (pointInPolygon(p, polygon)) return 0;
  let best = Infinity;
  for (let i = 0; i < polygon.length; i++) best = Math.min(best, pointSegmentDistance(p, polygon[i], polygon[(i + 1) % polygon.length]));
  return best;
}

/** Signed distance from p to a rounded rectangle [0,w]x[0,h] with corner radius r: negative inside. */
export function roundedRectSignedDistance(p, w, h, r) {
  const qx = Math.abs(p[0] - w / 2) - (w / 2 - r);
  const qy = Math.abs(p[1] - h / 2) - (h / 2 - r);
  return Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0) - r;
}
