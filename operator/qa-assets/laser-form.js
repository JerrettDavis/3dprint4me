// Pure form logic for the laser cutting designs page, kept free of the DOM so it can be unit tested.
// Values arrive as strings from inputs. Anything that is not a finite number is rejected up front
// with a field-named message instead of reaching a generator as NaN.
const num = (value, name) => {
  const text = String(value ?? "").trim();
  const n = text === "" ? NaN : Number(text);
  if (!Number.isFinite(n)) throw new Error(`${name}: enter a number`);
  return n;
};

export function boxArgs(v) {
  return {
    inner: { x: num(v.x, "Inside width"), y: num(v.y, "Inside depth"), z: num(v.z, "Inside height") },
    thickness: num(v.thickness, "Material thickness"),
    tabMm: num(v.tab, "Finger width"),
    kerf: num(v.kerf, "Kerf"),
    lid: v.lid,
    sheet: { width: num(v.sheetW, "Sheet width"), height: num(v.sheetH, "Sheet height") },
    title: String(v.title ?? "Box")
  };
}

export function couponArgs(v, kerfSeries) {
  return {
    thickness: num(v.thickness, "Material thickness"),
    series: kerfSeries({ start: num(v.start, "Start kerf"), step: num(v.step, "Step"), count: num(v.count, "Pairs") })
  };
}

export function rotaryArgs(v) {
  return {
    mode: v.mode,
    diameter: num(v.d, "Cylinder diameter"),
    heightMm: num(v.h, "Band height"),
    motif: v.motif,
    motifMm: num(v.w, "Motif width")
  };
}
