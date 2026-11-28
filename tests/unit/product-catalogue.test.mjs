import test from 'node:test';
import assert from 'node:assert/strict';
import { validateProduct, productHref, resolveProductLink, isCurrentProduct } from '../../public/assets/js/catalogue/contract.js';
import { getGenerator, listPublicGenerators } from '../../public/assets/js/customize/registry.js';
import { PRODUCTS } from '../../public/assets/js/catalogue/products.js';
import { sensitiveKeys } from '../../public/assets/js/customize/schema.js';
import { launchProducts, additionalProducts, productAtRevision } from '../../scripts/catalogue-seeds.mjs';
import { latestProducts } from '../../public/assets/js/catalogue/views.js';

const example = () => ({ id: 'little-witch', revision: 1, generatorId: 'pumpkin', generatorVersion: 10,
  title: 'Little witch', category: 'Seasonal', summary: 'A playful pumpkin lantern.', status: 'published',
  params: {}, images: [{ src: '/assets/images/products/catalogue/little-witch-r1.webp', alt: 'Orange pumpkin with witch hat', kind: 'render' }] });

test('public records normalize complete settings and never retain internal fields', () => {
  const result = validateProduct(example());
  assert.equal(result.params.diameter_mm, getGenerator('pumpkin').schema.diameter_mm.default);
  assert.ok(Object.keys(result.params).length > 20);
  assert.throws(() => validateProduct({ ...example(), sourceWorkId: 'private-request' }));
  assert.throws(() => validateProduct({ ...example(), params: { unknown: 1 } }));
});
test('historical snapshots remain immutable data while generator updates disable their use', () => {
  const product = validateProduct(example());
  const generator = { ...getGenerator(product.generatorId), version: product.generatorVersion + 1 };
  const options = { getGenerator: () => generator, allowHistorical: true };
  const safe = validateProduct(product, options);
  assert.deepEqual(safe, product);
  assert.equal(resolveProductLink(generator, '?product=little-witch&revision=1', [safe]).status, 'stale');
  assert.throws(() => validateProduct(product, { getGenerator: () => generator }));
  const sensitiveGenerator = { ...generator, schema: { ...generator.schema, diameter_mm: { ...generator.schema.diameter_mm, sensitive: true } } };
  assert.throws(() => validateProduct(product, { ...options, getGenerator: () => sensitiveGenerator }));
});

test('sensitive values and redaction markers are rejected before publication', () => {
  const g = getGenerator('wifi-tag');
  for (const password of ['customer-secret', '[redacted]', '']) {
    assert.throws(() => validateProduct({ ...example(), generatorId: g.id, generatorVersion: g.version, params: { password } }));
  }
  const result = validateProduct({ ...example(), generatorId: g.id, generatorVersion: g.version, params: { security: 'nopass' } });
  assert.equal(Object.hasOwn(result.params, 'password'), false);
  assert.throws(() => validateProduct({ ...example(), generatorId: g.id, generatorVersion: g.version, params: { security: 'WPA' } }), 'public Wi-Fi previews use open demonstration networks');
});

test('public image paths cannot fetch remote resources or traverse to private files', () => {
  for (const src of ['https://example.com/x.webp', '//example.com/x.webp', '/api/private-file', '/assets/images/products/../../secret.webp', '/assets/images/products/x.webp?token=private', '/assets/images/products/x.svg']) {
    assert.throws(() => validateProduct({ ...example(), images: [{ src, alt: 'Preview', kind: 'render' }] }));
  }
  assert.throws(() => validateProduct({ ...example(), title: ' ' }));
  assert.throws(() => validateProduct({ ...example(), images: [] }));
  assert.throws(() => validateProduct({ ...example(), revision: 0 }));
});

test('links pin immutable revision and resolve the exact pictured configuration', () => {
  const first = validateProduct(example());
  const second = validateProduct({ ...example(), revision: 2, params: { diameter_mm: 160 } });
  assert.equal(productHref(first), '/customize/g/pumpkin/?product=little-witch&revision=1');
  assert.equal(productHref(first, { request: true }), '/customize/g/pumpkin/?product=little-witch&revision=1&intent=request');
  const found = resolveProductLink(getGenerator('pumpkin'), '?product=little-witch&revision=1', [second, first]);
  assert.equal(found.status, 'ready');
  assert.equal(found.product.revision, 1);
  assert.equal(found.params.diameter_mm, getGenerator('pumpkin').schema.diameter_mm.default);
});

test('bad, withdrawn, mismatched and stale links explain failure instead of substituting defaults', () => {
  const g = getGenerator('pumpkin');
  const p = validateProduct(example());
  assert.equal(resolveProductLink(g, '', [p]).status, 'none');
  for (const search of ['?product=missing&revision=1', '?product=little-witch', '?revision=1', '?product=little-witch&revision=1&revision=2', '?product=little-witch&revision=01']) {
    const result = resolveProductLink(g, search, [p]);
    assert.equal(result.status, 'unavailable');
    assert.equal(result.params, undefined);
  }
  assert.equal(resolveProductLink(g, '?product=little-witch&revision=1', [{ ...p, status: 'withdrawn' }]).status, 'unavailable');
  assert.equal(resolveProductLink(getGenerator('vase'), '?product=little-witch&revision=1', [p]).status, 'unavailable');
  assert.equal(resolveProductLink({ ...g, version: g.version + 1 }, '?product=little-witch&revision=1', [p]).status, 'stale');
});

test('withdrawal also blocks older pinned links, including after a later republish', () => {
  const g = getGenerator('pumpkin');
  const original = validateProduct(example());
  const withdrawal = { ...original, revision: 2, status: 'withdrawn' };
  const republished = { ...original, revision: 3 };
  assert.equal(resolveProductLink(g, '?product=little-witch&revision=1', [original, withdrawal]).status, 'unavailable');
  assert.equal(resolveProductLink(g, '?product=little-witch&revision=1', [original, withdrawal, republished]).status, 'unavailable');
  assert.equal(resolveProductLink(g, '?product=little-witch&revision=3', [original, withdrawal, republished]).status, 'ready');
});

test('every public generator has representative published, usable shop examples', () => {
  const current = latestProducts(PRODUCTS).filter(isCurrentProduct).filter(p => p.status === 'published');
  assert.equal(current.length, 45);
  assert.equal(listPublicGenerators().length, 19);
  for (const g of listPublicGenerators()) {
    const products = current.filter(p => p.generatorId === g.id);
    assert.ok(products.length >= 1, `${g.id} needs a representative example`);
    assert.equal(new Set(products.map(p => JSON.stringify(p.params))).size, products.length, g.id);
    for (const p of products) {
      assert.doesNotThrow(() => validateProduct(p));
      assert.equal(resolveProductLink(g, `?product=${p.id}&revision=${p.revision}`, PRODUCTS).status, 'ready');
      assert.equal(p.images.length, 2);
    }
  }
});

test('thirty approved launch candidates retain their original generator coverage and valid distinct safe settings', () => {
  const products = launchProducts();
  const launchIds = ['vase', 'infinity-fidget', 'route-shield', 'wifi-tag', 'rating-card', 'name-plate', 'pumpkin', 'display-sign', 'gridfinity-base', 'gridfinity-bin'];
  assert.equal(products.length, 30);
  assert.equal(new Set(products.map(p => p.id)).size, 30);
  assert.deepEqual([...new Set(products.map(p => p.generatorId))].sort(), [...launchIds].sort());
  for (const id of launchIds) {
    const g = getGenerator(id);
    const entries = products.filter(p => p.generatorId === g.id);
    assert.equal(entries.length, 3, g.id);
    assert.equal(new Set(entries.map(p => JSON.stringify(p.params))).size, 3, g.id);
    for (const p of entries) {
      assert.doesNotThrow(() => validateProduct(p));
      assert.equal(p.images.length, 2, 'each product has a gallery of two views');
      if (g.id === 'vase') assert.equal(p.params.construction, 'hollow', 'merchandised vases have a usable cavity');
      for (const key of sensitiveKeys(g)) assert.equal(Object.hasOwn(p.params, key), false);
    }
  }
});


test('ornament revisions preserve historical settings and use separate current renders', () => {
const generator = getGenerator('holiday-ornament');
for (const scene of ['snowman', 'snowflake-lace', 'round-photo']) {
const id = `holiday-ornament-${scene}`;
const history = PRODUCTS.filter(p => p.id === id).sort((a, b) => a.revision - b.revision);
assert.deepEqual(history.map(p => [p.revision, p.generatorVersion]), [[1, 3], [2, 4]]);
const [original, current] = history;
assert.equal(original.params.scene, scene);
assert.equal(original.params.name, 'Noel');
assert.equal(original.params.year, '');
assert.deepEqual(current.params, original.params);
assert.equal(resolveProductLink(generator, `?product=${id}&revision=1`, PRODUCTS).status, 'stale');
assert.equal(resolveProductLink(generator, `?product=${id}&revision=2`, PRODUCTS).status, 'ready');
for (const [index, suffix] of ['', '-detail'].entries()) {
assert.match(original.images[index].src, new RegExp(`${id}-r1${suffix}\\.webp(?:\\?|$)`));
assert.match(current.images[index].src, new RegExp(`${id}-r2${suffix}\\.webp(?:\\?|$)`));
}
}
});

test('seed products cover all public generators with valid safe configurations', () => {
const seeds = [...launchProducts(), ...additionalProducts()];
assert.equal(seeds.length, 45);
assert.deepEqual([...new Set(seeds.map(p => p.generatorId))].sort(), listPublicGenerators().map(g => g.id).sort());
for (const product of seeds) {
assert.doesNotThrow(() => validateProduct(product));
for (const key of sensitiveKeys(getGenerator(product.generatorId))) assert.equal(Object.hasOwn(product.params, key), false);
}
});


test('new seed revisions assign both gallery images their own revision', () => {
  const seed = additionalProducts().find(p => p.id === 'holiday-ornament-snowman');
  const next = productAtRevision(seed, 2);
  assert.deepEqual(next.images.map(image => image.src), [
    '/assets/images/products/catalogue/holiday-ornament-snowman-r2.webp',
    '/assets/images/products/catalogue/holiday-ornament-snowman-r2-detail.webp',
  ]);
  assert.equal(seed.revision, 1);
  assert.match(seed.images[1].src, /-r1-detail\.webp$/);
});
