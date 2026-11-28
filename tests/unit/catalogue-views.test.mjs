import test from 'node:test';
import assert from 'node:assert/strict';
import { renderShop, renderProduct, filterProducts } from '../../public/assets/js/catalogue/views.js';
import { PRODUCTS } from '../../public/assets/js/catalogue/products.js';
import { listPublicGenerators } from '../../public/assets/js/customize/registry.js';

test('shop exposes product detail links and genuine generator categories', () => {
  const html = renderShop(PRODUCTS);
  assert.equal((html.match(/class="catalogue-card"/g) ?? []).length, filterProducts(PRODUCTS).length);
  for (const generator of listPublicGenerators()) {
    assert.ok(filterProducts(PRODUCTS).filter(p => p.generatorId === generator.id).length >= 1, generator.id);
    assert.ok(html.includes(`/shop/${PRODUCTS.find(p => p.generatorId === generator.id).id}/`), generator.id);
  }
  assert.match(html, /href="\/shop\/pumpkin-witch\/"/);
  assert.match(html, /type="search"/);
  assert.match(html, /name="category"/);
  assert.doesNotMatch(html, /customer@example|checkout|\$0/);
});
test('stale snapshots disappear from discovery and explain recovery on their detail page', () => {
  const stale = { ...PRODUCTS[0], generatorVersion: 0 };
  assert.equal(filterProducts([stale]).length, 0);
  assert.match(renderProduct(stale), /needs review after a generator update/);
  assert.doesNotMatch(renderProduct(stale), /Request this design/);
});

test('product detail links request and editing to its exact revision, with honest quote and render labels', () => {
  const p = PRODUCTS.find(p => p.id === 'pumpkin-witch');
  const html = renderProduct(p, { dimensionsMm: [80, 80, 105] });
  assert.match(html, /product=pumpkin-witch&amp;revision=1&amp;intent=request/);
  assert.match(html, /Request this design/);
  assert.match(html, /Customize this design/);
  assert.match(html, /quote/i);
  assert.match(html, /studio render/i);
  assert.match(html, /80 × 80 × 105 mm/);
  assert.doesNotMatch(html, /sourceWorkId|operatorId/);
});

test('search and category filters combine, ignore withdrawn snapshots and escape public text', () => {
  assert.equal(filterProducts(PRODUCTS, { category: 'Seasonal', query: 'witch' }).length, 1);
  assert.equal(filterProducts(PRODUCTS, { category: 'Organization', query: 'witch' }).length, 0);
  assert.equal(filterProducts([{ ...PRODUCTS[0], status: 'withdrawn' }]).length, 0);
  const changed = { ...PRODUCTS[0], title: '<script>bad()</script>', summary: '<img onerror="bad()">' };
  const html = renderProduct(changed);
  assert.doesNotMatch(html, /<script>|<img onerror/);
  assert.match(html, /&lt;script&gt;/);
});

test('withdrawn product pages offer recovery without displaying an order action or images', () => {
  const html = renderProduct({ ...PRODUCTS[0], status: 'withdrawn' });
  assert.match(html, /unavailable/i);
  assert.match(html, /href="\/shop\/"/);
  assert.doesNotMatch(html, /Request this design|<img/);
});


test('product markup has no trailing whitespace when optional media is absent', () => {
  const html = renderProduct(PRODUCTS.find(p => p.id === 'holiday-ornament-snowman' && p.revision === 2));
  assert.doesNotMatch(html, /[ \t]+$/m);
});
