#!/usr/bin/env node
// ─────────────────────────────────────────────────────────────────────────────
// sync-catalog.mjs — rebuild the storefront catalog from the business sheets.
//
// Inputs (export the Google Sheets as CSV into data/):
//   data/inventory-women.csv, -men.csv, -girls.csv, -boy.csv   ← "website inventory" sheet tabs
//   data/price-list.csv                                         ← "Price list" sheet
//   data/catalog-config.json                                    ← aliases, inquiry-only SKUs, rounding
//   catalog-images/<SKU>_<n>.<ext>                              ← product photos (n = 1, 2, 3 …)
//
// Outputs:
//   inventory.json                          ← stock per SKU/size (runtime source of truth)
//   index.html + aark-website.html          ← the GENERATED CATALOG block (CATALOG_FILES,
//                                             PRODUCT_IMAGES, CATALOG_SIZES, CATALOG_PRICE_BY_SIZE,
//                                             CATALOG_FABRIC, SKU_ALIASES)
//
// Usage:  node tools/sync-catalog.mjs [--dry-run]
// ─────────────────────────────────────────────────────────────────────────────
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const DRY = process.argv.includes('--dry-run');
const rd = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8');
const cfg = JSON.parse(rd('data/catalog-config.json'));

// ── CSV helpers ─────────────────────────────────────────────────────────────
function parseCsv(text) {
  const rows = [];
  for (const line of text.split(/\r?\n/)) {
    if (!line.trim()) continue;
    const cells = []; let cur = ''; let q = false;
    for (let i = 0; i < line.length; i++) {
      const ch = line[i];
      if (q) { if (ch === '"' && line[i + 1] === '"') { cur += '"'; i++; } else if (ch === '"') q = false; else cur += ch; }
      else if (ch === '"') q = true;
      else if (ch === ',') { cells.push(cur); cur = ''; }
      else cur += ch;
    }
    cells.push(cur);
    rows.push(cells.map((c) => c.trim()));
  }
  return rows;
}

// Kids size labels: "1-2 yrs" → "1-2yr" (matches the site's existing "5-6yr" style)
const normSize = (s) => (/^newborn$/i.test(s) ? 'Newborn' : s.replace(/\s*yrs?$/i, 'yr').replace(/\s+/g, ''));
const ADULT = ['XS', 'S', 'M', 'L', 'XL', 'XXL'];
const ageStart = (s) => (s === 'Newborn' ? 0 : parseInt(s, 10));

// ── 1. Inventory sheet ──────────────────────────────────────────────────────
const sheet = {}; // sku → { tab, stock: {size: qty}, sizes: [...], price }
for (const tab of ['women', 'men', 'girls', 'boy']) {
  const rows = parseCsv(rd(`data/inventory-${tab}.csv`));
  const header = rows[0];
  const sizeCols = header.slice(1).filter((h) => !/^(total|price)$/i.test(h));
  const priceIdx = header.findIndex((h) => /^price$/i.test(h));
  for (const r of rows.slice(1)) {
    const sku = r[0].toUpperCase();
    if (!sku) continue;
    const stock = {};
    sizeCols.forEach((h, i) => { stock[normSize(h)] = parseInt(r[i + 1] || '0', 10) || 0; });
    const price = priceIdx > 0 ? parseInt(r[priceIdx] || '', 10) : NaN;
    sheet[sku] = { tab, stock, sizes: sizeCols.map(normSize), price: Number.isFinite(price) ? price : null };
  }
}

// ── 2. Price list (SKU ranges like "SC001-12, 20-23, SF012" or "MK001-MK005") ─
function expandCodes(spec) {
  const out = [];
  let prefix = null; let width = 3;
  for (let tok of spec.split(',')) {
    tok = tok.trim().toUpperCase();
    if (!tok) continue;
    const [a, b] = tok.split('-').map((s) => s.trim());
    const ma = a.match(/^([A-Z]*)(\d+)$/);
    if (!ma) continue;
    if (ma[1]) { prefix = ma[1]; width = ma[2].length; }
    if (!prefix) continue;
    const start = parseInt(ma[2], 10);
    let end = start;
    if (b) { const mb = b.match(/^([A-Z]*)(\d+)$/); if (mb) end = parseInt(mb[2], 10); }
    for (let n = start; n <= end; n++) out.push(prefix + String(n).padStart(width, '0'));
  }
  return out;
}
// Age band from the product name: "(1-6)", "(kids 7-14)", "(7-10 y/o)" → {lo, hi}
function bandOf(name) {
  const m = name.match(/\((?:kids\s*)?(\d+)\s*-\s*(\d+)/i);
  return m ? { lo: +m[1], hi: +m[2] } : null;
}
const priceList = {}; // sku → { name, adult: price } | { name, bands: [{lo,hi,price}] }
const BOY_KURTA = /boy kurta/i; // boys kurta rows carry no codes — they apply to every BK SKU
for (const r of parseCsv(rd('data/price-list.csv')).slice(1)) {
  const [, name, codes, priceStr] = r;
  const price = parseInt(priceStr, 10);
  if (!name || !Number.isFinite(price)) continue;
  let skus = expandCodes(codes || '');
  if (!skus.length && BOY_KURTA.test(name)) skus = Object.keys(sheet).filter((s) => s.startsWith('BK'));
  const band = bandOf(name);
  for (const sku of skus) {
    const e = (priceList[sku] ||= { name, bands: [] });
    if (band) e.bands.push({ ...band, price });
    else { e.adult = price; e.name = name; }
  }
}

// ── 3. Price rounding: "nearest price ending in 70" (₹1,100 → ₹1,070, ₹2,000 → ₹1,970) ─
function roundPrice(p) {
  if (cfg.priceRounding !== 'nearest-70' || !Number.isFinite(p)) return p;
  const lower = Math.floor((p - 70) / 100) * 100 + 70;
  const upper = lower + 100;
  return (p - lower) <= (upper - p) ? lower : upper; // ties round down
}

// ── 4. Photos ───────────────────────────────────────────────────────────────
const imgDir = path.join(ROOT, 'catalog-images');
const allImages = fs.readdirSync(imgDir).filter((f) => /\.(jpe?g|png|webp)$/i.test(f));
const imageAlias = Object.fromEntries(Object.entries(cfg.siteSkuAliases).map(([oldSku, newSku]) => [newSku, oldSku]));
function imagesFor(sku) {
  for (const key of [sku, imageAlias[sku]].filter(Boolean)) {
    const numbered = allImages
      .map((f) => ({ f, m: f.match(new RegExp(`^${key}_(\\d{1,2})\\.(jpe?g|png|webp)$`, 'i')) }))
      .filter((x) => x.m)
      .sort((a, b) => a.m[1] - b.m[1])
      .map((x) => `catalog-images/${x.f}`);
    if (numbered.length) return numbered;
    const legacy = allImages.find((f) => new RegExp(`^${key}_\\d{3,}\\.(jpe?g|png)$`, 'i').test(f));
    if (legacy) return [`catalog-images/${legacy}`];
  }
  return [];
}

// ── 5. Fabric from the price-list product name ─────────────────────────────
const FABRIC_WORDS = [
  [/narayanpet/i, 'Narayanpet Cotton'], [/mangalagiri/i, 'Mangalagiri Cotton'], [/chanderi/i, 'Chanderi'],
  [/nizam/i, 'Nizam Cotton'], [/jacquard/i, 'Jacquard'], [/lenin|linen/i, 'Linen & Ikkat'],
  [/silk/i, 'Silk'], [/ikkat.*kalamkari|kalamkari.*ikkat/i, 'Ikkat & Kalamkari Cotton'], [/ikkat/i, 'Ikkat Cotton'],
  [/hand ?print|\bhp\b/i, 'Hand-block Printed Cotton'], [/kalamkari|kalamkar/i, 'Kalamkari Cotton'],
  [/handloom/i, 'Handloom'], [/cotton/i, 'Cotton'],
];
const fabricOf = (name) => (FABRIC_WORDS.find(([re]) => re.test(name || '')) || [])[1] || null;

// ── 6. Build the catalog ────────────────────────────────────────────────────
const skip = new Set(cfg.skipSkus || []);
const products = []; const warnings = []; const inventory = {};
function addProduct(sku, { inquiry }) {
  if (skip.has(sku)) return;
  const imgs = imagesFor(sku);
  if (!imgs.length) { warnings.push(`${sku}: no photo in catalog-images/ — left off the site`); return; }
  const row = sheet[sku]; const pl = priceList[sku];
  const isKid = row ? (row.tab === 'girls' || row.tab === 'boy') : /^(K|BK)/.test(sku);
  let price = null; let sizes = ADULT; let priceBySize = null;
  if (!isKid) {
    price = roundPrice(row?.price ?? pl?.adult ?? NaN);
    if (!Number.isFinite(price)) price = null;
  } else if (pl?.bands?.length) {
    const bands = [...pl.bands].sort((a, b) => a.lo - b.lo);
    const colSizes = row ? row.sizes : (sku.startsWith('BK') ? ['1-2yr', '3-4yr', '5-6yr', '7-8yr', '9-10yr'] : ['Newborn', '1-2yr', '3-4yr', '5-6yr', '7-8yr', '9-10yr', '11-12yr', '13-14yr']);
    const bandFor = (s) => { const a = ageStart(s); return bands.find((b) => a >= (b.lo === 1 ? 0 : b.lo) && a < b.hi) || null; };
    sizes = colSizes.filter((s) => {
      if (s === 'Newborn') return (row?.stock[s] || 0) > 0 && bandFor(s);
      return bandFor(s) || (row?.stock[s] || 0) > 0;
    });
    priceBySize = {};
    for (const s of sizes) {
      const b = bandFor(s) || bands.reduce((best, x) => (Math.abs(x.lo - ageStart(s)) < Math.abs(best.lo - ageStart(s)) ? x : best));
      priceBySize[s] = roundPrice(b.price);
    }
    price = Math.min(...Object.values(priceBySize));
    if (row) for (const s of sizes) if (!bandFor(s)) warnings.push(`${sku}: size ${s} has stock but no price band — priced at ₹${priceBySize[s]}`);
  } else {
    sizes = row ? row.sizes.filter((s) => s !== 'Newborn' || row.stock[s] > 0) : ['1-2yr', '3-4yr', '5-6yr', '7-8yr', '9-10yr'];
  }
  if (!inquiry && price == null) warnings.push(`${sku}: in stock but no price — shown as "Price on request"`);
  products.push({ sku, price, sizes, priceBySize, images: imgs, fabric: fabricOf(pl?.name), inquiry });
  if (!inquiry && row) {
    inventory[sku] = Object.fromEntries(sizes.map((s) => [s, row.stock[s] || 0]));
  }
}

// Existing site order first (keeps current shop ordering stable), then new SKUs by series.
const currentHtml = rd('index.html');
const currentOrder = [...(currentHtml.match(/const CATALOG_FILES\s*=\s*\[([\s\S]*?)\];/)?.[1] || '')
  .matchAll(/'([A-Z]+\d+)_/g)].map((m) => cfg.siteSkuAliases[m[1]] || m[1]);
const SERIES_ORDER = ['SC', 'ST', 'F0', 'SF', 'LF', 'AK', 'AL', 'CS', 'LS', 'SS', 'SH', 'LT', 'JS', 'WM', 'MK', 'KF', 'KS', 'KC', 'KJ', 'BK'];
const seriesRank = (s) => { const i = SERIES_ORDER.indexOf(s.slice(0, 2)); return i < 0 ? 99 : i; };
const inquiry = new Set(cfg.inquirySkus);
const inStock = Object.keys(sheet).filter((s) => !inquiry.has(s));
const ordered = [
  ...[...inquiry].sort((a, b) => seriesRank(a) - seriesRank(b) || a.localeCompare(b)),
  ...currentOrder.filter((s) => inStock.includes(s)),
  // New SKUs: newest-first sort shows the END of the list first, so reverse series order here.
  ...inStock.filter((s) => !currentOrder.includes(s)).sort((a, b) => seriesRank(b) - seriesRank(a) || b.localeCompare(a)),
];
const seen = new Set();
for (const sku of ordered) {
  if (seen.has(sku)) continue; seen.add(sku);
  addProduct(sku, { inquiry: inquiry.has(sku) });
}

// ── 7. Emit ─────────────────────────────────────────────────────────────────
const ext = (p) => path.extname(p.images[0]).slice(1);
const js = (o) => JSON.stringify(o).replace(/"/g, "'");
const block = [
  '// ── BEGIN GENERATED CATALOG — do not edit by hand; run `node tools/sync-catalog.mjs` ──',
  '// Source: data/inventory-*.csv (website inventory sheet), data/price-list.csv, data/catalog-config.json',
  'const CATALOG_FILES = [',
  ...products.map((p) => `  '${p.sku}_${p.price ?? 'na'}.${ext(p)}',`),
  '];',
  '',
  'const PRODUCT_IMAGES = {',
  ...products.map((p) => `  ${p.sku}: [${p.images.map((i) => `'${i}'`).join(',')}],`),
  '};',
  '',
  '// Per-SKU size list (sheet columns) — overrides SERIES_META.sizes',
  'const CATALOG_SIZES = {',
  ...products.map((p) => `  ${p.sku}: ${js(p.sizes)},`),
  '};',
  '',
  '// Kids items priced by age band: { size: price }',
  'const CATALOG_PRICE_BY_SIZE = {',
  ...products.filter((p) => p.priceBySize).map((p) => `  ${p.sku}: ${js(p.priceBySize)},`),
  '};',
  '',
  '// Fabric from the price-list product name (falls back to SERIES_META.fabric)',
  'const CATALOG_FABRIC = {',
  ...products.filter((p) => p.fabric).map((p) => `  ${p.sku}: '${p.fabric}',`),
  '};',
  '',
  '// Old product codes → current codes, so old shared links (#product-F0002) still open',
  `const SKU_ALIASES = ${js(cfg.siteSkuAliases)};`,
  '// ── END GENERATED CATALOG ──',
].join('\n');

const BEGIN = '// ── BEGIN GENERATED CATALOG';
const END = '// ── END GENERATED CATALOG ──';
function inject(html) {
  if (html.includes(BEGIN)) {
    const a = html.indexOf(BEGIN); const b = html.indexOf(END) + END.length;
    return html.slice(0, a) + block + html.slice(b);
  }
  // First run: replace the hand-maintained CATALOG_FILES block with the generated one and
  // drop the old PRODUCT_IMAGES block (the generated block carries both).
  const cf = html.match(/const CATALOG_FILES\s*=\s*\[[\s\S]*?\n\];\n/);
  const pi = html.match(/const PRODUCT_IMAGES\s*=\s*\{[\s\S]*?\n\};\n/);
  if (!cf || !pi) throw new Error('Could not find CATALOG_FILES / PRODUCT_IMAGES blocks');
  return html.replace(pi[0], '').replace(cf[0], block + '\n');
}

const sortSizesKey = (s) => (ADULT.includes(s) ? ADULT.indexOf(s) : 10 + ageStart(s));
const invOut = Object.fromEntries(Object.keys(inventory).sort().map((sku) => [sku,
  Object.fromEntries(Object.entries(inventory[sku]).sort((a, b) => sortSizesKey(a[0]) - sortSizesKey(b[0])))]));

const summary = {
  products: products.length,
  inStock: products.filter((p) => !p.inquiry).length,
  inquiryOnly: products.filter((p) => p.inquiry).length,
  units: Object.values(invOut).reduce((s, r) => s + Object.values(r).reduce((a, b) => a + b, 0), 0),
};
console.log('Catalog:', summary);
if (warnings.length) console.log('\nNotes:\n  ' + warnings.join('\n  '));

if (!DRY) {
  for (const f of ['index.html', 'aark-website.html']) fs.writeFileSync(path.join(ROOT, f), inject(rd(f)));
  fs.writeFileSync(path.join(ROOT, 'inventory.json'), JSON.stringify(invOut, null, 2) + '\n');
  console.log('\nWrote index.html, aark-website.html, inventory.json');
} else {
  fs.writeFileSync('/tmp/catalog-block.js', block);
  console.log('\n(dry run) block written to /tmp/catalog-block.js');
}
