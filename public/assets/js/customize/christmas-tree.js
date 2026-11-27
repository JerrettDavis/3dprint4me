export function treeDimensions(p) {
  const topper=p.topper==='star'?12:0;
  const lightRadius=p.light_diameter_mm/2+0.5;
  return {height:p.height_mm,radius:p.diameter_mm/2,bodyHeight:p.height_mm-topper,
    topperHeight:topper,baseHeight:5,ribRadius:1.3,
    lightRadius,lightRoof:p.light_height_mm+lightRadius+2,lightOuterRadius:lightRadius+2};
}
