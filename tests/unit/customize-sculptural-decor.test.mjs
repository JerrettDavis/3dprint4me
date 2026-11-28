import assert from 'node:assert/strict';
import test from 'node:test';
import {loadEngine} from '../../customizer/framework/engine.js';
import {readFileSync} from 'node:fs';
import * as opentype from 'opentype.js';
import {validateParams} from '../../public/assets/js/customize/schema.js';

const wasm = await loadEngine();
const fontBytes=readFileSync(new URL('../../customizer/static/fonts/Poppins-Bold.ttf',import.meta.url));
const defaultFont=(opentype.parse ?? opentype.default.parse)(fontBytes.buffer.slice(fontBytes.byteOffset,fontBytes.byteOffset+fontBytes.byteLength));
async function model(id, overrides = {}, presentation = false) {
  const {default: definition} = await import(`../../public/assets/js/customize/generators/${id}.js`);
  const {default: build} = await import(`../../customizer/generators/${id}/build.js`);
  const result = validateParams(definition, overrides);
  assert.ok(result.ok, result.errors.join('; '));
  return build(result.value, {wasm, presentation, font:result.value.font==='poppins-bold'?defaultFont:null});
}
const release = result => result.solids.forEach(({solid}) => solid.delete());

test('layered tree has a genuinely scalloped, non-axisymmetric bough section', async () => {
  const result = await model('christmas-tree');
  try {
    const tree = result.solids.find(part => part.name === 'Tier 1').solid;
    const raw = tree.slice(8), bounds = raw.bounds();
    const section = raw.translate([-(bounds.min[0]+bounds.max[0])/2,-(bounds.min[1]+bounds.max[1])/2]);
    const rotated = section.rotate(5.625), changed = section.subtract(rotated);
    try { assert.ok(changed.area() > 0.5, 'the tier must have shaped boughs, not a circular cone'); }
    finally { changed.delete(); rotated.delete(); section.delete(); raw.delete(); }
  } finally { release(result); }
});

test('gift box includes a dimensional, separately printable bow', async () => {
  const result = await model('holiday-gift-box');
  try {
    const bow = result.solids.find(part => part.name === 'Gift bow');
    assert.ok(bow, 'the complete box needs a separately printable bow');
    const bounds = bow.solid.boundingBox();
    assert.ok(bounds.max[2] - bounds.min[2] >= 5, 'bow needs substantial raised folds');
    assert.ok(bounds.max[0] - bounds.min[0] >= 39, 'bow needs generous tapered loops across the lid');
    assert.ok(bounds.max[1] - bounds.min[1] >= 20, 'bow needs shaped trailing ribbon tails');
    assert.ok(Math.abs(bounds.min[2]) < 1e-5, 'bow must print on the bed');
    const pieces = bow.solid.decompose();
    try { assert.equal(pieces.length, 1, 'bow must print as one connected piece'); }
    finally { pieces.forEach(piece => piece.delete()); }
  } finally { release(result); }
});

test('countdown starts with a bundled proportional font and high-contrast light lettering', async () => {
  const {default:definition} = await import('../../public/assets/js/customize/generators/holiday-countdown.js');
  const {value} = validateParams(definition, {});
  assert.equal(value.font, 'poppins-bold');
  const result = await model('holiday-countdown', {model_kind:'body'});
  try { assert.equal(result.solids.find(part => part.name==='Display title').color, value.tile_color); }
  finally { release(result); }
});

test('gift-box wrapping and separate bow stay within the full print layout for all shapes', async () => {
  for (const shape of ['present','evergreen','stocking']) {
    const result = await model('holiday-gift-box', {shape, inner_width_mm:40, inner_length_mm:60});
    try {
      const bow = result.solids.find(part => part.name === 'Gift bow').solid;
      const bands = result.solids.find(part => part.name === 'Box wrapping bands').solid;
      const body = result.solids.find(part => part.name === 'Box body').solid;
      const b = bow.boundingBox(), bb = bands.boundingBox();
      assert.ok(b.max[1] + 3.99 <= bb.min[1], 'bow needs its own bed space');
      const components = bow.decompose();
      try { assert.equal(components.length, 1, `${shape}: bow folds must stay connected`); }
      finally { components.forEach(part => part.delete()); }
      const overlap = body.intersect(bands);
      try { assert.ok(Math.abs(overlap.volume()) < 1e-5, 'wrapping colors must not overlap'); }
      finally { overlap.delete(); }
    } finally { release(result); }
  }
  const coupon = await model('holiday-gift-box', {model_kind:'fit'});
  try { assert.equal(coupon.solids.length,2); }
  finally { release(coupon); }
});

test('countdown frame has dimensional seasonal ornament clear of the tracks', async () => {
  const result = await model('holiday-countdown', {model_kind:'body'});
  try {
    const crest = result.solids.find(part => part.name === 'Seasonal crest');
    assert.ok(crest, 'display needs a visible seasonal focal ornament');
    assert.ok(crest.solid.boundingBox().max[2] > 5, 'crest must stand proud of the flat plaque');
    const board = result.solids.find(part => part.name === 'Countdown display').solid;
    const overlap = board.intersect(crest.solid);
    try { assert.ok(Math.abs(overlap.volume()) < 1e-5, 'colors must partition without overlap'); }
    finally { overlap.delete(); }
  } finally { release(result); }
});

test('countdown crown and plaque leave the actual assembled tiles and marker unobstructed', async () => {
  for (const style of ['tree','mantel']) {
    const result = await model('holiday-countdown', {style}, true);
    try {
      const trim = result.solids.filter(part => ['Plaque molding','Seasonal crest'].includes(part.name));
      const moving = result.solids.filter(part => /^Day \d+ tile$/.test(part.name) || part.name === 'Day marker');
      for (const a of trim) for (const b of moving) {
        const overlap = a.solid.intersect(b.solid);
        try { assert.ok(Math.abs(overlap.volume()) < 1e-5, `${style}: ${a.name} obstructs ${b.name}`); }
        finally { overlap.delete(); }
      }
    } finally { release(result); }
  }
});

test('spinner frame has raised dimensional detailing without changing the bearing sample', async () => {
  const ornament = await model('holiday-spinner');
  const sample = await model('holiday-spinner', {model_kind:'fit'});
  try {
    const frame = ornament.solids.find(part => part.name === 'Outer frame').solid;
    assert.ok(frame.boundingBox().max[2] > 8.5, 'frame needs actual raised sculptural detail');
    assert.equal(sample.solids.length, 2);
    assert.ok(sample.solids.every(part => part.solid.boundingBox().max[2] <= 8.00001));
  } finally { release(ornament); release(sample); }
});

test('spinner star frame has a clear notch between two long outer points', async () => {
  const result = await model('holiday-spinner');
  try {
    const frame = result.solids.find(part => part.name === 'Outer frame').solid;
    const bounds = frame.boundingBox(), size = bounds.max[0]-bounds.min[0];
    const radius = size/(2*Math.cos(Math.PI/10))*0.75, angle = Math.PI/2+Math.PI/5;
    const raw = wasm.Manifold.cylinder(1,0.4,0.4,16);
    const probe = raw.translate([radius*Math.cos(angle),radius*Math.sin(angle),3]);
    const overlap = frame.intersect(probe);
    try { assert.ok(overlap.volume() < 1e-6, 'star valleys must visibly cut between the five points'); }
    finally { overlap.delete(); probe.delete(); raw.delete(); }
  } finally { release(result); }
});

test('spinner embossed centers retain free motion at both clearance endpoints', async () => {
  for (const center of ['star','snowflake','gift']) for (const clearance_mm of [0.25,0.5]) {
    const result = await model('holiday-spinner', {silhouette:'bauble',center,clearance_mm});
    try {
      const parent = result.solids.at(-2).solid, child = result.solids.at(-1).solid;
      for (const angle of [0,90,180,270]) {
        const c = child.translate([0,0,-2.8]), rotated = c.rotate([angle,0,0]);
        const positioned = rotated.translate([0,0,2.8]), overlap = parent.intersect(positioned);
        try { assert.ok(Math.abs(overlap.volume()) < 1e-4, `${center}: center collision at ${angle}°`); }
        finally { overlap.delete(); positioned.delete(); rotated.delete(); c.delete(); }
      }
    } finally { release(result); }
  }
});
