// Curated launch choices. Public records contain normalized full settings, not mutable preset references.
import { writeFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import { getGenerator } from '../public/assets/js/customize/registry.js';
import { validateProduct } from '../public/assets/js/catalogue/contract.js';
import { PRODUCTS } from '../public/assets/js/catalogue/products.js';

const selections = [
  ['vase', 'Vases & planters', ['dune', 'blossom', 'faceted-planter']],
  ['infinity-fidget', 'Fidgets', ['classic', 'knurled', 'spheres']],
  ['route-shield', 'Signs & badges', ['route-66', 'i-95', 'us-101']],
  ['wifi-tag', 'Wi-Fi signs', ['placard', 'keychain', 'card']],
  ['rating-card', 'Gifts & fun', ['toilet', 'mug', 'five-star']],
  ['name-plate', 'Names & signs', ['classic', 'keychain', 'office']],
  ['pumpkin', 'Seasonal', ['cute', 'witch', 'lattice']],
  ['display-sign', 'Business displays', ['starter', 'no-cards', 'sign-only']],
  ['gridfinity-base', 'Organization', ['standard', 'light', 'magnetic']],
  ['gridfinity-bin', 'Organization', ['standard', 'divided', 'labeled']],
];
const names = {
'holiday-gift-box': ['Wrapped gift box'],
'winter-scene-kit': ['Reindeer and sleigh scene'],
'christmas-tree': ['Layered evergreen tree'],
'holiday-countdown': ['Christmas countdown tree'],
'holiday-flexi': ['Articulated reindeer friend'],
'holiday-spinner': ['Holiday star spinner'],
  'holiday-ornament': ['Snowman name ornament', 'Snowflake lace ornament', 'Round photo ornament'],
  'skull-keychain': ['Reinforced skull keychain', 'Single-color skull keychain', 'Large skull bag charm'],
  'skeleton-figure': ['Flat-back skeleton figure', 'Screw-on head skeleton', 'Interlocked flexi skeleton'],
  'vase': ['Dune vase', 'Blossom vase', 'Faceted planter'],
  'infinity-fidget': ['Classic folding fidget', 'Knurled folding fidget', 'Round-block folding fidget'],
  'route-shield': ['Route 66 sign', 'Interstate 95 sign', 'US 101 sign'],
  'wifi-tag': ['Guest Wi-Fi placard', 'Guest Wi-Fi keychain', 'Guest Wi-Fi card'],
  'rating-card': ['Throne review card', 'Coffee review card', 'Five-star review card'],
  'name-plate': ['Classic name sign', 'Name keychain', 'Office name sign'],
  'pumpkin': ['Cute pumpkin', 'Little witch pumpkin', 'Lattice pumpkin lantern'],
  'display-sign': ['Business counter sign', 'Welcome table sign', 'Business sign panel'],
  'gridfinity-base': ['Gridfinity baseplate', 'Light Gridfinity baseplate', 'Magnetic Gridfinity baseplate'],
  'gridfinity-bin': ['Gridfinity storage bin', 'Divided Gridfinity bin', 'Label-ready Gridfinity bin'],
};

export function launchProducts() { return productsFor(selections); }

export function additionalProducts() {
  return productsFor([
    ['holiday-ornament', 'Seasonal', ['snowman', 'snowflake-lace', 'round-photo']],
['holiday-gift-box', 'Seasonal', ['present']],
['winter-scene-kit', 'Seasonal', ['reindeer-sleigh']],
['christmas-tree', 'Seasonal', ['layered']],
['holiday-countdown', 'Seasonal', ['tree']],
['holiday-flexi', 'Seasonal', ['reindeer']],
['holiday-spinner', 'Seasonal', ['star']],
    ['skull-keychain', 'Gifts & fun', ['loop', 'engraved', 'large']],
    ['skeleton-figure', 'Gifts & fun', ['fused', 'threaded', 'flex']],
  ]);
}

function productsFor(choices) {
  return choices.flatMap(([generatorId, category, designs]) => {
    const g = getGenerator(generatorId);
    return designs.map((designId, index) => {
      const d = g.designs.find(design => design.id === designId);
      if (!d) throw new Error('A catalogue seed design was removed.');
      const id = `${generatorId}-${designId}`;
      const params = { ...d.params };
      if (generatorId === 'wifi-tag') Object.assign(params, { security: 'nopass', ssid: 'Guest Wi-Fi' });
      if (generatorId === 'vase') params.construction = 'hollow';
      const title = names[generatorId][index];
      return validateProduct({ id, revision: 1, generatorId, generatorVersion: g.version, params,
        title, category, summary: d.blurb || g.blurb, status: 'published',
        images: [{ src: `/assets/images/products/catalogue/${id}-r1.webp`, alt: `${title}, studio render`, kind: 'render' },
          { src: `/assets/images/products/catalogue/${id}-r1-detail.webp`, alt: `${title}, alternate studio view`, kind: 'render' }] });
    });
  });
}

export function productAtRevision(product, revision) {
return { ...product, revision, images: product.images.map(image => ({
...image, src: image.src.replace(/-r1(?=-detail\.webp|\.webp)/, `-r${revision}`),
})) };
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  // Released snapshots are immutable. Append new products; never regenerate old settings.
  const products = [...PRODUCTS];
  for (const product of [...launchProducts(), ...additionalProducts()]) {
    const previous = products.filter(existing => existing.id === product.id);
    if (!previous.length) products.push(product);
    // A new generator version receives a new revision; historical links keep
    // their original settings and remain explicitly stale.
    else if (previous.every(existing => existing.generatorVersion < product.generatorVersion)) {
      const revision = Math.max(...previous.map(existing => existing.revision)) + 1;
      products.push(productAtRevision(product, revision));
    }
  }
  await writeFile(new URL('../public/assets/js/catalogue/products.js', import.meta.url),
    `// Generated by scripts/catalogue-seeds.mjs. Immutable launch revision snapshots.\nexport const PRODUCTS = ${JSON.stringify(products, null, 2)};\n`);
  console.log(`Preserved existing revisions; wrote ${products.length} normalized public product snapshots.`);
}
