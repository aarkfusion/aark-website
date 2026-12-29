/**
 * Catalogue search must find products by fabric, garment type, audience,
 * occasion and SKU — the gaps the 28 Dec audit found (W-08).
 * Run: node tests/unit/test-search.mjs
 */
import { loadBrowserApp } from './_browser-context.mjs';

const { api: { searchProducts, products } } = loadBrowserApp(['searchProducts', 'products']);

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
