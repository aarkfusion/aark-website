/**
 * Catalogue search must find products by fabric, garment type, audience,
 * occasion and SKU — the gaps the 28 Dec audit found (W-08).
 * Run: node tests/unit/test-search.mjs
 */
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

// app.js is written for a browser. Stub just enough of one to evaluate it.
const noop = () => {};
const el = new Proxy({}, {
  get: (_, k) => (k === 'style' || k === 'classList' || k === 'dataset') ? el
    : (k === 'innerHTML' || k === 'textContent' || k === 'value') ? ''
    : (k === 'children' || k === 'childNodes') ? [] : noop,
  set: () => true,
});
const ctx = {
  document: {
    getElementById: () => null, querySelector: () => null, querySelectorAll: () => [],
    addEventListener: noop, createElement: () => el, body: el, documentElement: el,
  },
  window: { addEventListener: noop, matchMedia: () => ({ matches: false, addEventListener: noop }), location: { hash: '', search: '' }, scrollTo: noop, innerWidth: 1280 },
  localStorage: { getItem: () => null, setItem: noop, removeItem: noop },
  fetch: () => ({ then: () => ({ then: () => ({ catch: noop }), catch: noop }), catch: noop }),
  // app.js logs init failures for the DOM pieces we deliberately stubbed out;
  // drop those so a real error still stands out.
  console: { ...console, error: (...a) => { if (!String(a[0]).startsWith('[init]')) console.error(...a); } },
  setTimeout, clearTimeout, requestAnimationFrame: noop, navigator: { userAgent: '' },
  IntersectionObserver: class { observe() {} unobserve() {} disconnect() {} },
};
ctx.globalThis = ctx;
vm.createContext(ctx);
for (const f of ['assets/js/config.js', 'assets/js/catalog.generated.js', 'assets/js/app.js']) {
  vm.runInContext(readFileSync(f, 'utf8'), ctx, { filename: f });
}
vm.runInContext('this.api = { searchProducts, products };', ctx);
const { searchProducts, products } = ctx.api;

let failed = 0;
const ok = (c, label) => { console.log(`  ${c ? '✓' : '✗'} ${label}`); if (!c) failed++; };

ok(products.length > 200, `catalogue built in test context (${products.length} products)`);

// The audit's own test queries.
const hits = q => searchProducts(q).length;
ok(hits('SC001') >= 1, 'SKU search finds the product');
ok(searchProducts('SC001')[0].sku === 'SC001', 'exact SKU ranks first');
ok(hits('kalamkari kurti') >= 5, `"kalamkari kurti" returns several (${hits('kalamkari kurti')}, was 1)`);
ok(hits('organic cotton') >= 1, `"organic cotton" degrades to cotton rather than empty (${hits('organic cotton')}, was 0)`);

// Audience words: the catalogue only stores women | kids | men.
ok(hits('mens kurta') >= 5, `"mens kurta" finds men's kurtas (${hits('mens kurta')}, was 0)`);
ok(searchProducts('mens kurta').every(p => p.group === 'men'), 'every "mens kurta" result is menswear');
ok(hits('girls frock') >= 5, `"girls frock" finds kids frocks (${hits('girls frock')}, was 0)`);
ok(searchProducts('girls frock').every(p => p.group === 'kids'), 'every "girls frock" result is kidswear');

// Occasion is derived from the same rules the occasion pages use.
ok(hits('wedding') >= 5, `"wedding" returns pieces (${hits('wedding')}, was 0)`);

// Synonyms.
ok(hits('dress') >= 10, `"dress" finds frocks via synonym (${hits('dress')}, was 18 by luck)`);
ok(searchProducts('kurta').every(p => /kurta/i.test(`${p.name} ${p.categoryLabel}`)) , 'kurta is not confused with kurti');

// Colour is not in the catalogue at all — this documents the gap rather than hiding it.
ok(hits('maroon') === 0, 'colour search returns nothing: no colour data exists yet (see W-08 notes)');

console.log(failed ? `\n${failed} search test(s) failed` : '\nAll search tests passed');
process.exit(failed ? 1 : 0);
