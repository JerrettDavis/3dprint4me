// Pumpkin geometry. The body is a closed parametric surface (pumpkin-shape.js); hollow shells
// subtract an inset copy of the smooth shape; faces, a lattice, the stem pocket and a bowl's
// tongue-and-recess joint are booleans on top of that. Every temporary goes through `t` and is
// freed in `finally`; only the returned solids stay alive (buildModel frees those).
import { baseCut, bottomHoleRadius, faceBox, geometry, holeCeiling, openCut, resolution, splitCut, surfaceMesh, tealightFit, TEALIGHT_OPENING_MM } from "../../../public/assets/js/customize/pumpkin-shape.js";
import { safeName } from "../../framework/model.js";
import { buildFace, faceSpec } from "./faces.js";
import { facePrintWarnings } from './printability.js';
import { latticeCutter } from "./lattice.js";
import { solidFromMesh } from "./mesh.js";
import { pegHole, stemBody, stemSizes } from "./stem.js";

const FLOOR_MIN = 1.2;      // closed floor of a hollow shell (mm)
const LIP = 3.5;            // height of a bowl's tongue (mm)
const JOINT_GAP = 0.25;     // clearance between a bowl's tongue and its lid recess (mm)
const BED_GAP = 8;          // space between laid-out parts (mm)
const BED_WARN = 250;       // widest layout before we mention the printer bed (mm)
// Booleans along a face outline leave vertices a few millionths of a millimetre apart (float32
// noise), which the site's analyzer counts as zero-area triangles. Collapsing edges this short
// moves a surface by at most this much, far below anything printable.
const CLEAN_MM = 0.0005;
const PEG_MIN_DEPTH = 3;    // shallowest usable peg hole (mm)
const PIECE_GAP = 0.15;    // clearance around a glue-in face piece, and under it (mm)

const free = o => { try { o?.delete?.(); } catch { /* best effort */ } };
const STYLE_TITLE = { solid: "solid", hollow: "hollow", vase: "vase", bowl: "bowl" };

export default async function build(p, ctx) {
  if (p.body_source === "reference") return (await import("./reference-build.js")).default(p, ctx);
  if (p.style === "hollow" && p.opening === "closed" && !(p.face !== "none" && p.face_style === "cutout") && p.decoration !== "lattice") {
    throw new Error("A sealed hollow pumpkin traps its roof supports. Choose an open top or bottom, a cut-through face, or a lattice surface so the supports can be removed.");
  }
  const { wasm } = ctx;
  const { Manifold, CrossSection } = wasm;
  const temps = [];
  const t = o => { if (o) temps.push(o); return o; };
  // An output solid is no longer a temporary.
  const keep = o => { const i = temps.indexOf(o); if (i >= 0) temps.splice(i, 1); return o; };
  const solids = [];
  const warnings = [];
  let ok = false;
  try {
    const g = geometry(p);
    const hollow = p.style === "hollow" || p.style === "bowl";
    const vase = p.style === "vase";
    const bowl = p.style === "bowl";
    const wall = p.wall_mm;
    const multi = p.multicolor;
    const color = c => (multi ? c : p.body_color);
    const topOpen = vase || (p.style === "hollow" && p.opening === "top");
    const stemMode = topOpen ? "none" : p.stem;

    let faceStyle = p.face === "none" || vase ? "none" : p.face_style;
    if (faceStyle === "cutout" && !hollow) throw new Error("A cut-through face needs a hollow shell or a bowl.");
    // Without multi-color the inlay is made as separate pieces: pockets in the pumpkin, and loose
    // pieces (slightly smaller all round) printed flat beside it, to glue in.
    const glueIn = faceStyle === "inlay" && !multi;
    if (p.decoration === "lattice" && p.style !== "hollow") throw new Error("A lattice needs a hollow shell.");

    // ---- Outer surface, flat base and (vase / open top) the top cut ----
    const res = resolution(p);
    const rough = t(solidFromMesh(wasm, surfaceMesh(g, res, { withTexture: true })));
    const base = baseCut(p, g);
    const zBase = base.z;
    let outer = t(rough.trimByPlane([0, 0, 1], zBase));
    if (topOpen) outer = t(outer.trimByPlane([0, 0, -1], -openCut(p, g).z));
    // Inner surfaces (the cavity, a face's skin, a bowl's joint) are the smooth shape inset by w mm
    // along the surface normal, so the wall is even whatever the shape.
    const shrunk = w => t(solidFromMesh(wasm, surfaceMesh(g, res, { withTexture: false, inset: w })));

    // ---- Hollow: subtract a scaled-in copy. The scaled copy must stay inside the real surface. ----
    let cavity = null, c0 = null;
    if (hollow) {
      // The inset follows the smooth meridian, so a steep, deeply grooved shoulder can leave a
      // sliver outside the real surface. A slightly thicker inset (noted) fixes it; refuse if not.
      let thick = 1;
      for (const step of [1, 1.15, 1.3, 1.5, 1.75, 2]) {
        c0 = shrunk(wall * step);
        thick = step;
        if (!(t(c0.subtract(rough)).volume() > 1e-3)) break;
        if (step === 2) throw new Error("The wall doesn't fit inside this shape. Make the wall thinner or the shape milder.");
      }
      if (thick > 1) warnings.push("This shape is steep and deeply grooved, so the wall is a little thicker than asked in places.");
      if (p.style === "hollow" && p.opening === "bottom") {
        const floorLevel = Math.max(zBase, -g.b + wall, c0.boundingBox().min[2]) + 0.6;
        let section = t(c0.slice(floorLevel));
        // The hole in the base is the cavity's width at the floor, narrowed to the chosen share of the flat base.
        const holeR = bottomHoleRadius(p, g);
        if (!section.isEmpty() && (p.bottom_hole_pct ?? 100) < 100) section = t(section.intersect(t(CrossSection.circle(holeR, 64))));
        if (section.isEmpty()) throw new Error("The hole in the base is too small to open the cavity. Make the bottom hole larger.");
        let column = t(t(section.extrude(floorLevel - zBase + 1.6)).translate([0, 0, zBase - 1]));
        // A hole wider than the flat base is a straight bore up to just inside the cavity, 2.4 mm below the mouth.
        if ((p.bottom_hole_pct ?? 100) > 100) {
          const top = holeCeiling(p, g).z;
          column = t(t(CrossSection.circle(holeR, 96).extrude(top - zBase + 1)).translate([0, 0, zBase - 1]));
        }
        cavity = t(Manifold.union([c0, column]));
      } else {
        cavity = t(c0.trimByPlane([0, 0, 1], zBase + Math.max(FLOOR_MIN, wall)));
      }
    }
    let shell = hollow ? t(outer.subtract(cavity)) : outer;
    const onePiece = (m, message) => {
      const parts = m.decompose();
      const n = parts.length;
      for (const x of parts) free(x);
      if (n !== 1) throw new Error(message);
    };

    // ---- Lattice ----
    if (p.decoration === "lattice") {
      const cutter = latticeCutter(wasm, p, g, zBase, wall, t);
      if (!cutter) throw new Error("The lattice has no room at this size. Use fewer rows, or make the pumpkin larger.");
      t(cutter);
      shell = t(shell.subtract(cutter));
      onePiece(shell, "The lattice holes would cut the pumpkin into pieces. Use fewer or smaller holes.");
    }

    // ---- Face ----
    const faceSolids = [];
    const gluePieces = [];     // [{ name, solid }]: loose pieces to glue into the pockets
    if (faceStyle !== "none") {
      const fb = faceBox(p, g);
      if (fb.top > g.top * 0.8) throw new Error("The face reaches the top of the pumpkin. Move the face lower or make it smaller.");
      if (fb.bottom < zBase + 2) throw new Error("The face reaches the base. Move the face higher or make it smaller.");
      const parts = buildFace(CrossSection, faceSpec(p), fb.width, t, { optimize: !ctx.presentation && faceStyle === 'cutout' && p.optimize_cutouts !== false });
      warnings.push(...facePrintWarnings(p, faceStyle, parts, glueIn));
      const reach = g.a * (1 + g.ob) + 5;
      const prism = cs => t(t(t(cs.extrude(reach)).rotate([90, 0, 0])).translate([0, 0, fb.centerZ]));
      if (faceStyle === "cutout") {
        if (parts.main) shell = t(shell.subtract(prism(parts.main)));
        if (!ctx.presentation) onePiece(shell, "The cut-through face would separate part of the pumpkin. Make the face smaller or use an inlay.");
      } else {
        const depth = Math.min(p.face_depth_mm, hollow ? (faceStyle === "engraved" ? Math.max(0.4, wall - 0.8) : wall) : Infinity);
        const skin = hollow && depth >= wall - 1e-9 ? c0 : shrunk(depth);
        const region = cs => t(t(prism(cs).intersect(outer)).subtract(skin));
        for (const [name, cs, c] of [["Face", parts.main, p.face_color], ["Cheeks", parts.accent, p.cheek_color]]) {
          if (!cs) continue;
          const inlay = region(cs);
          // Extend the pocket cutter through the exterior instead of subtracting only
// the clipped inlay. Shared outer triangles otherwise survive as coincident
// orange sheets on the face and obscure the colored surface in previews.
const pocket = t(prism(cs).subtract(skin));
shell = t(shell.subtract(pocket));
          if (faceStyle === "inlay" && !glueIn) faceSolids.push({ name, solid: inlay, color: color(c) });
          if (glueIn) {
            const small = t(cs.offset(-PIECE_GAP, "Round", 2, 24));
            if (small.isEmpty()) continue;
            const pieceSkin = hollow && depth >= wall - 1e-9 ? shrunk(Math.max(wall - PIECE_GAP - 0.05, 0.2)) : shrunk(Math.max(depth - PIECE_GAP - 0.05, 0.2));
            gluePieces.push({ name, solid: t(t(prism(small).intersect(outer)).subtract(pieceSkin)) });
          }
        }
      }
    }

    // ---- Stem fitting (on the shell, or on the lid for a bowl) ----
    const pocketDepth = hollow ? Math.max(0.4, Math.min(1, wall - 0.8)) : 2;
    const sizes = stemSizes(p, pocketDepth);
    const zPole = g.profile(Math.PI).z;
    const zFloor = zPole - pocketDepth;
    let stem = null;               // { solid, loose }
    const fitStem = top => {
      if (stemMode === "none") return top;
      const pocketR = sizes.flangeR + (stemMode === "peg" ? 0.2 : 0);
      let body = top;
      let sp = p;
      if (stemMode === "peg") {
        // A keyed hole in the top of the pumpkin, nothing hanging below it. In a hollow pumpkin it
        // simply runs on through the wall into the cavity (vertical walls: nothing to bridge or
        // support), as far as the cavity floor allows.
        let depth = p.peg_length_mm + 0.8;
        if (hollow) depth = Math.min(depth, zFloor - (zBase + Math.max(FLOOR_MIN, wall)) - 1);
        if (depth < PEG_MIN_DEPTH) throw new Error("The pumpkin is too small for a plugged stem. Use a fused stem, or make the pumpkin taller.");
        const hole = t(t(pegHole(wasm, p, depth, t)).translate([0, 0, zFloor]));
        body = t(body.subtract(hole));
        const peg = Math.min(p.peg_length_mm, depth - 0.8);
        if (peg < p.peg_length_mm - 1e-9) {
          sp = { ...p, peg_length_mm: peg };
          warnings.push(`The peg is ${peg.toFixed(1)} mm long, as deep as the wall at the top allows. A thicker wall allows a longer peg.`);
        }
      }
      if (stemMode === "peg" || multi) {
        const pocket = t(t(t(CrossSection.circle(pocketR, 48)).extrude(pocketDepth + 12)).translate([0, 0, zFloor]));
        body = t(body.subtract(pocket));
      }
      const whole = t(stemBody(wasm, sp, pocketDepth, stemMode === "peg"));
      stem = { solid: whole, loose: stemMode === "peg" };
      if (stemMode === "fused" && !multi) { body = t(Manifold.union([body, t(whole.translate([0, 0, zFloor]))])); stem = null; }
      return body;
    };

    // ---- Bowl: split, tongue on the bowl, recess in the lid ----
    let bowlSolid = null, lidSolid = null;
    let bodySolid = shell;
    if (bowl) {
      const zs = splitCut(p, g).z;
      bowlSolid = t(shell.trimByPlane([0, 0, -1], -zs));
      let lid = t(shell.trimByPlane([0, 0, 1], zs));
      const section = t(c0.slice(zs));
      if (section.isEmpty()) throw new Error("The lid split is above the inside of the pumpkin. Lower the lid split.");
      const column = (cs, h, z) => t(t(cs.extrude(h)).translate([0, 0, z]));
      const half = wall / 2;
      const tongue = t(t(column(t(section.offset(half - JOINT_GAP, "Round", 2, 48)), LIP + 0.4, zs - 0.4).intersect(shrunk(half + JOINT_GAP))).subtract(c0));
      bowlSolid = t(Manifold.union([bowlSolid, tongue]));
      const recess = t(column(t(section.offset(half + 0.1, "Round", 2, 48)), LIP + 0.6, zs - 0.4).intersect(shrunk(half)));
      lid = t(lid.subtract(recess));
      lidSolid = fitStem(lid);
      bodySolid = bowlSolid;
      onePiece(lidSolid, "The lid would come out in pieces. Move the lid split or change the stem settings.");
    } else {
      bodySolid = fitStem(shell);
    }

    // ---- Lay out on the bed (z = 0) ----
    const dz = -zBase;
    const finish = m => keep(t(t(m).simplify(CLEAN_MM)));
    const bodyFinal = finish(bodySolid.translate([0, 0, dz]));
    solids.push({ name: bowl ? "Bowl" : "Pumpkin", solid: bodyFinal, color: p.body_color });
    for (const f of faceSolids) solids.push({ name: f.name, solid: finish(f.solid.translate([0, 0, dz])), color: f.color });
    let right = bodyFinal.boundingBox().max[0];
    // Glue-in face pieces lie flat (outer face up) in a row in front of the pumpkin.
    if (gluePieces.length) {
      const bb = bodyFinal.boundingBox();
      let cursor = bb.min[0], count = 0;
      const rowTop = bb.min[1] - BED_GAP;
      for (const { name, solid } of gluePieces) {
        if (ctx.presentation) {
          solids.push({ name: `${name} piece`, solid: finish(solid.translate([0, 0, dz])), color: p.body_color });
          continue;
        }
        for (const comp of t(solid).decompose().map(x => t(x))) {
          const lying = t(comp.rotate([-90, 0, 0]));
          const b = lying.boundingBox();
          if (b.max[0] - b.min[0] < 1 || b.max[2] - b.min[2] < 0.3) continue;   // a sliver, not a piece
          count++;
          solids.push({ name: `${name} piece ${count}`, solid: finish(lying.translate([cursor - b.min[0], rowTop - b.max[1], -b.min[2]])), color: p.body_color });
          cursor += b.max[0] - b.min[0] + 4;
        }
      }
      if (count) warnings.push(`${count} face pieces print flat in front of the pumpkin, outer side up (a little support under the curve helps). Glue each into its pocket; they are 0.15 mm smaller all round, in any color you like.`);
    }
    let stemAnchor = null;     // the stem's fused/loose placement for a lid
    if (bowl) {
      const zs = splitCut(p, g).z;
      const lidBox = lidSolid.boundingBox();
      const dx = ctx.presentation ? 0 : right + BED_GAP - lidBox.min[0];
      const lidDz = ctx.presentation ? dz : -zs;
      const lidFinal = finish(lidSolid.translate([dx, 0, lidDz]));
      solids.push({ name: "Lid", solid: lidFinal, color: p.body_color });
      right = lidFinal.boundingBox().max[0];
      stemAnchor = { dx, dz: lidDz };
    }
    if (stem && stemMode !== "none") {
      const anchor = stemAnchor ?? { dx: 0, dz };
      let placed;
      if (stem.loose && !ctx.presentation) {
        const flipped = t(stem.solid.rotate([180, 0, 0]));
        const box = flipped.boundingBox();
        placed = finish(flipped.translate([right + BED_GAP + sizes.flangeR - (box.min[0] + box.max[0]) / 2, 0, -box.min[2]]));
        right = placed.boundingBox().max[0];
      } else {
        placed = finish(stem.solid.translate([anchor.dx, 0, zFloor + anchor.dz]));
      }
      solids.push({ name: "Stem", solid: placed, color: color(p.stem_color) });
    }

    // ---- Notes for the customer ----
    const tall = bodyFinal.boundingBox();
    if (vase) warnings.push("The file is set to Spiral vase mode (one continuous wall, open top; about a quarter of the time and filament of a solid). If your slicer ignores that setting, switch Spiral vase on and use at least 3 solid bottom layers.");
    if (hollow && !topOpen) {
      if (p.style === "hollow" && p.opening === "closed") {
        warnings.push("The inside of the dome needs supports: the file allows automatic tree supports to start on the inner floor. Remove them through the cut-through face or lattice openings. Inspect the sliced preview and keep this removal access clear.");
      } else warnings.push("The inside of the dome needs supports: the file turns on tree supports from the build plate (they grow inside the cavity and come out through the opening)." + (bowl ? " Print the lid on its flat rim." : ""));
    }
    if (p.style === "hollow" && p.opening === "bottom") {
      const fit = tealightFit(p);
      warnings.push(fit.opening >= TEALIGHT_OPENING_MM ? `Inside: about ${fit.opening.toFixed(0)} mm wide and ${fit.height.toFixed(0)} mm tall, enough for a standard tealight.` : `Inside: about ${fit.opening.toFixed(0)} mm wide, narrower than a standard 38 mm tealight. Turn on "Fit a tealight" or make the pumpkin larger.`);
    }
    if (stem?.loose) warnings.push("The stem prints on its own, upside down; its D-shaped peg goes into the hole in the top, flat side matched.");
    if (res.nu * res.rows > 60000) warnings.push("This pumpkin has a lot of surface detail and may take a moment to preview.");
    const span = Math.max(right - tall.min[0], tall.max[1] - tall.min[1]);
    if (span > BED_WARN) warnings.push(`The parts laid out side by side are about ${Math.round(span)} mm wide; check that they fit your printer's bed or split them in the slicer.`);

    // Closed accessible cavities have a solid floor: roof supports must be
    // allowed to start on it. Bottom-open cavities can grow supports from bed.
    // A vase is meant for spiral vase mode. Slicer settings remain editable.
    const slicerSettings = {};
    if (hollow) Object.assign(slicerSettings, { enable_support: "1", support_type: "tree(auto)", support_on_build_plate_only: p.style === "hollow" && p.opening === "closed" ? "0" : "1" });
    if (vase) Object.assign(slicerSettings, { spiral_mode: "1" });
    ok = true;
    const label = p.face !== "none" && !vase ? ` ${p.face}` : "";
    return { solids, warnings, slicerSettings, title: `Pumpkin (${STYLE_TITLE[p.style]}${label})`, filenameBase: safeName(`pumpkin-${p.style}-${Math.round(p.diameter_mm)}mm`) };
  } finally {
    for (const o of temps) free(o);
    if (!ok) for (const s of solids) free(s.solid);
  }
}
