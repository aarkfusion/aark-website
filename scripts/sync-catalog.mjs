#!/usr/bin/env node
// ─────────────────────────────────────────────────────────────────────────────
// sync-catalog.mjs — rebuild the storefront catalog from the business sheets.
//
// Inputs (export the Google Sheets as CSV into data/):
//   data/inventory-women.csv, -men.csv, -girls.csv, -boy.csv   ← "website inventory" sheet tabs
//   data/price-list.csv                                         ← "Price list" sheet
//   data/catalog-config.json                                    ← aliases, inquiry-only SKUs, rounding
//   assets/img/products/<SKU>_<n>.<ext>                         ← product photos (n = 1, 2, 3 …)
//
// Outputs:
//   inventory.json                          ← stock per SKU/size (runtime source of truth)
//   prices.json                             ← price per SKU/size (the order backend re-prices against it)
//   assets/js/catalog.generated.js          ← CATALOG_FILES, PRODUCT_IMAGES, CATALOG_SIZES,
//                                             CATALOG_PRICE_BY_SIZE, CATALOG_FABRIC, CATALOG_TITLES,
//                                             CATALOG_ADDED_ON, SKU_ALIASES
//
// Usage:  node scripts/sync-catalog.mjs [--dry-run]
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
const ADULT_ALL = [...ADULT, 'XXXL']; // XXXL is listed on a product only when it has stock
const ageStart = (s) => (s === 'Newborn' ? 0 : parseInt(s, 10));

// ── 1. Inventory sheet ──────────────────────────────────────────────────────
const sheet = {}; // sku → { tab, stock: {size: qty}, sizes: [...], price }
for (const tab of ['women', 'men', 'girls', 'boy']) {
  const rows = parseCsv(rd(`data/inventory-${tab}.csv`));
  const header = rows[0];
  const sizeCols = header.map((h, i) => ({ h, i }))
    .filter(({ h, i }) => i > 0 && !/^(total|price|series)/i.test(h));
  const seriesIdx = header.findIndex((h) => /^series$/i.test(h));
  const seriesEnIdx = header.findIndex((h) => /^series\s*\(english\)/i.test(h));
  const priceIdx = header.findIndex((h) => /^price$/i.test(h));
  // Kids tabs price per age band in their own columns: "Price (1-6 y)", "Price (7-14 y)"
  const bandCols = header.map((h, i) => ({ h, i })).filter(({ h }) => /^price/i.test(h) && /\d+\s*-\s*\d+/.test(h))
    .map(({ h, i }) => { const m = h.match(/(\d+)\s*-\s*(\d+)/); return { lo: +m[1], hi: +m[2], i }; });
  for (const r of rows.slice(1)) {
    const sku = r[0].toUpperCase();
    if (!sku) continue;
    const stock = {};
    sizeCols.forEach(({ h, i }) => { stock[normSize(h)] = parseInt(r[i] || '0', 10) || 0; });
    const price = priceIdx > 0 ? parseInt(r[priceIdx] || '', 10) : NaN;
    const bands = bandCols.map(({ lo, hi, i }) => ({ lo, hi, price: parseInt(r[i] || '', 10) }))
      .filter((b) => Number.isFinite(b.price));
    const series = seriesIdx >= 0 ? (r[seriesIdx] || '').trim() : '';
    const seriesEn = seriesEnIdx >= 0 ? (r[seriesEnIdx] || '').trim() : '';
    sheet[sku] = { tab, stock, sizes: sizeCols.map(({ h }) => normSize(h)), price: Number.isFinite(price) ? price : null, bands, series, seriesEn };
  }
}

// ── 1b. Sales the sheet doesn't know about yet ──────────────────────────────
// The order backend appends every sale to data/sales-log.json. For each sale made since
// the last sync (data/last-sync.json), compare that SKU/size in the new sheet with the
// previous sheet export (git HEAD):
//   • unchanged → the sheet wasn't updated for the sale → subtract it
//   • changed   → someone edited that cell → trust the sheet
// So re-syncing never puts sold pieces back on sale, and manual sheet edits always win.
import { execSync } from 'node:child_process';
const LAST_SYNC_PATH = 'data/last-sync.json';
const lastSync = fs.existsSync(path.join(ROOT, LAST_SYNC_PATH)) ? JSON.parse(rd(LAST_SYNC_PATH)).at : '1970-01-01T00:00:00Z';
const prevSheet = {}; // sku → size → qty, from the committed CSVs
for (const tab of ['women', 'men', 'girls', 'boy']) {
  let text = '';
  try { text = execSync(`git show HEAD:data/inventory-${tab}.csv`, { cwd: ROOT, stdio: ['ignore', 'pipe', 'ignore'] }).toString(); } catch { continue; }
  const rows = parseCsv(text); const header = rows[0] || [];
  const cols = header.map((h, i) => ({ h, i }))
    .filter(({ h, i }) => i > 0 && !/^(total|price|series)/i.test(h));
  for (const r of rows.slice(1)) {
    prevSheet[r[0].toUpperCase()] = Object.fromEntries(cols.map(({ h, i }) => [normSize(h), parseInt(r[i] || '0', 10) || 0]));
  }
}
const salesSinceSync = {}; // sku → size → qty
const salesLog = fs.existsSync(path.join(ROOT, 'data/sales-log.json')) ? JSON.parse(rd('data/sales-log.json')) : [];
for (const sale of salesLog) {
  if (Date.parse(sale.at) <= Date.parse(lastSync)) continue;
  for (const it of sale.items || []) {
    ((salesSinceSync[it.sku] ||= {})[it.size] ||= 0);
    salesSinceSync[it.sku][it.size] += Number(it.qty) || 0;
  }
}
function soldNotInSheet(sku, size, sheetQty) {
  const sold = (salesSinceSync[sku] || {})[size] || 0;
  if (!sold) return 0;
  const prev = (prevSheet[sku] || {})[size];
  return prev === sheetQty ? sold : 0; // cell untouched since last export → sale not reflected yet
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
const IMG_DIR = 'assets/img/products';
const GEN_PATH = 'assets/js/catalog.generated.js';
const imgDir = path.join(ROOT, IMG_DIR);
const allImages = fs.readdirSync(imgDir).filter((f) => /\.(jpe?g|png|webp)$/i.test(f));
const imageAlias = Object.fromEntries(Object.entries(cfg.siteSkuAliases).map(([oldSku, newSku]) => [newSku, oldSku]));
function imagesFor(sku) {
  for (const key of [sku, imageAlias[sku]].filter(Boolean)) {
    const numbered = allImages
      .map((f) => ({ f, m: f.match(new RegExp(`^${key}_(\\d{1,2})\\.(jpe?g|png|webp)$`, 'i')) }))
      .filter((x) => x.m)
      .sort((a, b) => a.m[1] - b.m[1])
      .map((x) => `${IMG_DIR}/${x.f}`);
    if (numbered.length) return numbered;
    const legacy = allImages.find((f) => new RegExp(`^${key}_\\d{3,}\\.(jpe?g|png)$`, 'i').test(f));
    if (legacy) return [`${IMG_DIR}/${legacy}`];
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
// ── 5b. Customer-facing product title from the price-list name ────────────
// "Lenin-ikkat aline (double fabric)" → "Linen-Ikkat A-Line (Double Fabric)"; age bands removed.
const SMALL = new Set(['with', 'and', 'in', 'of', 'on', 'the', 'a', '&']);
function cleanTitle(name) {
  if (!name) return null;
  let t = name
    .replace(/\s*\((?:kids\s*)?\d+\s*-\s*\d+[^)]*\)/gi, '')   // (1-6), (kids 7-14), (7-10 y/o)
    .replace(/\bkalamkar\b/gi, 'Kalamkari')
    .replace(/\ba-?line\b/gi, 'A-Line')
    .replace(/\blenin\b/gi, 'Linen')
    .replace(/\bHP\b/g, 'Hand-print')
    .replace(/\bfrock\s+frock\b/gi, 'Frock')
    .replace(/short\+skirt/gi, 'Short Skirt')
    .replace(/\(\s*(\d)\s*pc\s*\)/gi, '($1-Piece)')
    .replace(/(\d)\s*pc\b/gi, '$1-Piece')
    .replace(/set\(/gi, 'Set (')
    .replace(/\s+-\s+/g, ' – ')
    .replace(/\s+/g, ' ').trim();
  t = t.split(' ').map((w, i) => {
    if (i > 0 && SMALL.has(w.toLowerCase())) return w.toLowerCase();
    return w.replace(/(^|[-(&])([a-z])/g, (m, a, b) => a + b.toUpperCase());
  }).join(' ');
  // Wording fixes after title-casing
  t = t.replace(/\bCo-Ord\b/g, 'Co-ord')
    .replace(/\bTops\b/g, 'Top')
    .replace(/\bMen Kurta\b/g, "Men's Kurta")
    .replace(/\bBoy Kurta\b/g, 'Boys Kurta')
    .replace(/\bKid Frock\b/g, 'Kids Frock')
    .replace(/\bLong- Line\b/g, 'Long-Line')
    .replace(/Short&Short Top/g, 'Shorts & Short Top')
    .replace(/\bHand Print\b/g, 'Hand-print').replace(/\bHand-Print\b/g, 'Hand-print');
  if (/ Kid$/.test(t)) t = 'Kids ' + t.replace(/ Kid$/, '');
  return t;
}

const fabricOf = (name) => (FABRIC_WORDS.find(([re]) => re.test(name || '')) || [])[1] || null;

// ── 6. Build the catalog ────────────────────────────────────────────────────
const skip = new Set(cfg.skipSkus || []);
const products = []; const warnings = [];
const overridesUsed = new Set(); const inventory = {};
function addProduct(sku, { inquiry }) {
  if (skip.has(sku)) return;
  const imgs = imagesFor(sku);
  if (!imgs.length) { warnings.push(`${sku}: no photo in ${IMG_DIR}/ — left off the site`); return; }
  // Prices come from the inventory sheet only (adults: the Price column; kids: the
  // Price (1-6 y) / Price (7-14 y) columns). The price list supplies the product name
  // and fabric, never a price, so the two can never disagree on what a piece costs.
  const row = sheet[sku]; const pl = priceList[sku];
  const isKid = row ? (row.tab === 'girls' || row.tab === 'boy') : /^(K|BK)/.test(sku);
  let price = null; let priceBySize = null;
  let sizes = ADULT_ALL.filter((s) => ADULT.includes(s) || (row?.stock[s] || 0) > 0);
  if (!isKid) {
    if (row?.tab === 'men' || sku.startsWith('MK')) sizes = sizes.filter((s) => s !== 'XS' || (row?.stock.XS || 0) > 0); // men's chart starts at S
    price = roundPrice(row?.price ?? NaN);
    if (!Number.isFinite(price)) price = null;
  } else if (row?.bands?.length) {
    const bands = [...row.bands].sort((a, b) => a.lo - b.lo);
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
  // Inquiry-only items (photo but no row on the sheet) have no stock, so they carry no
  // price: the card and detail page show "Request for Inquiry" instead of a buyable price.
  if (inquiry) { price = null; priceBySize = null; }
  if (!inquiry && price == null) warnings.push(`${sku}: in stock but no price — shown as "Price on request"`);
  // Series name from the sheet's Series column, shown as "The <name> Series".
  // data/catalog-config.json → seriesOverrides can override the sheet by SKU or by
  // 2-letter prefix, for when the sheet has not caught up yet.
  const ov = cfg.seriesOverrides?.[sku] || cfg.seriesOverrides?.[sku.slice(0, 2)] || null;
  if (ov) overridesUsed.add(`${sku.slice(0, 2)}* → ${ov.series}${ov.english ? ` (${ov.english})` : ''}`);
  const seriesEn = (ov?.english || row?.seriesEn || '').trim() || null;
  const seriesRaw = (ov?.series || row?.series || '').trim();
  const series = !seriesRaw ? null
    : (/^the\s/i.test(seriesRaw) || /\sseries$/i.test(seriesRaw)) ? seriesRaw : `The ${seriesRaw} Series`;
  products.push({ sku, price, sizes, priceBySize, images: imgs, fabric: fabricOf(pl?.name), title: cleanTitle(pl?.name), inquiry, series, seriesEn });
  if (!inquiry && row) {
    inventory[sku] = Object.fromEntries(sizes.map((s) => {
      const sheetQty = row.stock[s] || 0;
      const sold = soldNotInSheet(sku, s, sheetQty);
      if (sold) warnings.push(`${sku} ${s}: ${sold} sold on the website since the last sync but the sheet still shows ${sheetQty} — subtracted (update the sheet)`);
      else if ((salesSinceSync[sku] || {})[s]) warnings.push(`${sku} ${s}: sold on the website since the last sync; sheet cell was edited — using the sheet (${sheetQty})`);
      return [s, Math.max(0, sheetQty - sold)];
    }));
  }
}

// First-seen date per SKU (data/catalog-added.json). Unseen SKUs get today's date, which drives
// the "New" badge and puts them first in the default "Newest First" shop sort.
const ADDED_PATH = 'data/catalog-added.json';
const addedOn = fs.existsSync(path.join(ROOT, ADDED_PATH)) ? JSON.parse(rd(ADDED_PATH)) : {};
const today = new Date().toISOString().slice(0, 10);

// Order: the shop's default sort shows the END of CATALOG_FILES first, so the list runs
// oldest → newest. Within one arrival date, series are interleaved (round-robin) so the
// first rows show a mix — co-ord set, frock, A-line, kurti … — instead of one series.
const SERIES_ORDER = ['CS', 'LF', 'F0', 'AL', 'AK', 'SC', 'ST', 'SF', 'LS', 'SS', 'SH', 'LT', 'JS', 'WM', 'MK', 'KF', 'KS', 'KC', 'KJ', 'BK'];
const seriesRank = (s) => { const i = SERIES_ORDER.indexOf(s.slice(0, 2)); return i < 0 ? 99 : i; };
// Sellable = every SKU on the inventory sheet (0 stock → shown sold out).
// Inquiry-only = has a photo but isn't on the sheet: the configured extras, plus anything
// that was listed before and has since been dropped from the sheet.
const inquiry = new Set([...cfg.inquirySkus, ...Object.keys(addedOn)].filter((s) => !sheet[s]));
const candidates = [...new Set([...Object.keys(sheet), ...inquiry])].filter((s) => !skip.has(s));
for (const s of candidates) addedOn[s] ||= today;
function interleave(skus) {
  const bySeries = new Map();
  for (const s of [...skus].sort((a, b) => seriesRank(a) - seriesRank(b) || a.localeCompare(b))) {
    const k = s.slice(0, 2); if (!bySeries.has(k)) bySeries.set(k, []); bySeries.get(k).push(s);
  }
  const out = []; const queues = [...bySeries.values()];
  while (queues.some((q) => q.length)) for (const q of queues) if (q.length) out.push(q.shift());
  return out; // display order (first = shown first)
}
const dates = [...new Set(candidates.map((s) => addedOn[s]))].sort(); // oldest → newest
const ordered = [];
for (const d of dates) {
  const batch = candidates.filter((s) => addedOn[s] === d);
  // in-stock first in display order, inquiry pieces after (they sink as sold-out anyway)
  const display = [...interleave(batch.filter((s) => !inquiry.has(s))), ...interleave(batch.filter((s) => inquiry.has(s)))];
  ordered.push(...display.reverse());
}
const seen = new Set();
for (const sku of ordered) {
  if (seen.has(sku)) continue; seen.add(sku);
  addProduct(sku, { inquiry: inquiry.has(sku) });
}

// ── 7. Emit ─────────────────────────────────────────────────────────────────
const ext = (p) => path.extname(p.images[0]).slice(1);
const js = (o) => JSON.stringify(o).replace(/"/g, "'");
const block = [
  '// ── BEGIN GENERATED CATALOG — do not edit by hand; run `npm run sync` (scripts/sync-catalog.mjs) ──',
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
  '// Customer-facing product names (from the price list; falls back to the series name)',
  'const CATALOG_TITLES = {',
  ...products.filter((p) => p.title).map((p) => `  ${p.sku}: ${JSON.stringify(p.title)},`),
  '};',
  '',
  '// Plain-English series name per SKU, from the sheet\'s "Series (English)" column',
  'const CATALOG_SERIES_EN = {',
  ...products.filter((p) => p.seriesEn).map((p) => `  ${p.sku}: ${JSON.stringify(p.seriesEn)},`),
  '};',
  '',
  '// Series name per SKU, from the Series column of the inventory sheet',
  '// (falls back to SERIES_META[prefix].series for pieces with no sheet row)',
  'const CATALOG_SERIES = {',
  ...products.filter((p) => p.series).map((p) => `  ${p.sku}: '${p.series}',`),
  '};',
  '',
  '// First date each product appeared on the site (drives the New badge + Newest First sort)',
  'const CATALOG_ADDED_ON = {',
  ...products.map((p) => `  ${p.sku}: '${addedOn[p.sku]}',`),
  '};',
  '',
  '// Old product codes → current codes, so old shared links (#product-F0002) still open',
  `const SKU_ALIASES = ${js(cfg.siteSkuAliases)};`,
  '// ── END GENERATED CATALOG ──',
].join('\n');

const sortSizesKey = (s) => (ADULT_ALL.includes(s) ? ADULT_ALL.indexOf(s) : 10 + ageStart(s));
const invOut = Object.fromEntries(Object.keys(inventory).sort().map((sku) => [sku,
  Object.fromEntries(Object.entries(inventory[sku]).sort((a, b) => sortSizesKey(a[0]) - sortSizesKey(b[0])))]));

[...overridesUsed].sort().forEach((o) => warnings.push(`series override in catalog-config.json: ${o}`));

const byPrefix = {};
products.filter((p) => p.series).forEach((p) => {
  (byPrefix[p.sku.slice(0, 2)] ||= new Set()).add(p.series);
});
Object.entries(byPrefix).filter(([, v]) => v.size > 1).forEach(([pre, v]) => {
  warnings.push(`${pre}*: the sheet gives more than one series name (${[...v].join(', ')}) — collection cards use the first`);
});

const summary = {
  products: products.length,
  inStock: products.filter((p) => !p.inquiry).length,
  inquiryOnly: products.filter((p) => p.inquiry).length,
  units: Object.values(invOut).reduce((s, r) => s + Object.values(r).reduce((a, b) => a + b, 0), 0),
};
console.log('Catalog:', summary);
if (warnings.length) console.log('\nNotes:\n  ' + warnings.join('\n  '));

if (!DRY) {
  fs.writeFileSync(path.join(ROOT, GEN_PATH), block + '\n');
  fs.writeFileSync(path.join(ROOT, 'inventory.json'), JSON.stringify(invOut, null, 2) + '\n');
  // prices.json — what the order backend re-prices every order against
  const pricesOut = Object.fromEntries(products.filter((p) => p.price != null).sort((a, b) => a.sku.localeCompare(b.sku))
    .map((p) => [p.sku, Object.fromEntries(p.sizes.map((s) => [s, p.priceBySize ? p.priceBySize[s] : p.price]))]));
  fs.writeFileSync(path.join(ROOT, 'prices.json'), JSON.stringify(pricesOut) + '\n');
  fs.writeFileSync(path.join(ROOT, LAST_SYNC_PATH), JSON.stringify({ at: new Date().toISOString() }) + '\n');
  const addedOut = Object.fromEntries(Object.keys(addedOn).sort().map((k) => [k, addedOn[k]]));
  fs.writeFileSync(path.join(ROOT, ADDED_PATH), JSON.stringify(addedOut, null, 1) + '\n');
  console.log(`\nWrote ${GEN_PATH}, inventory.json, prices.json, ${ADDED_PATH}`);
} else {
  fs.writeFileSync('/tmp/catalog-block.js', block);
  console.log('\n(dry run) block written to /tmp/catalog-block.js');
}
