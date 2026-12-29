/**
 * Sold-out and low-stock signals on catalogue cards (W-06, 28 Dec audit).
 * Run: node tests/unit/test-stock-badges.mjs
 */
import { readFileSync } from 'node:fs';
import { loadBrowserApp } from './_browser-context.mjs';

const { api, run } = loadBrowserApp([
  'products', 'getAvailableSizeCount', 'buildLowStockBadge',
  'LOW_STOCK_SIZE_THRESHOLD', 'isFullySoldOut',
]);
const { products, getAvailableSizeCount, buildLowStockBadge, LOW_STOCK_SIZE_THRESHOLD } = api;

let failed = 0;
const ok = (c, label) => { console.log(`  ${c ? '✓' : '✗'} ${label}`); if (!c) failed++; };

// Before inventory.json loads nothing is known, so nothing should be claimed.
ok(getAvailableSizeCount(products[0]) === null, 'size count is unknown before inventory loads');
ok(buildLowStockBadge(products[0]) === '', 'no badge rendered before inventory loads');

// Load the real stock file the way the page does.
const inventory = JSON.parse(readFileSync('inventory.json', 'utf8'));
run(`inventory = ${JSON.stringify(inventory)}; inventoryLoaded = true;`);

const tracked = products.filter(p => Object.prototype.hasOwnProperty.call(inventory, p.sku));
ok(tracked.length > 150, `stock rows found for ${tracked.length} products`);

const counts = tracked.map(getAvailableSizeCount);
ok(counts.every(c => typeof c === 'number' && c >= 0), 'every tracked product reports a numeric size count');

// Inquiry-only pieces have no stock row: unknown, not zero, and never badged.
const untracked = products.filter(p => !Object.prototype.hasOwnProperty.call(inventory, p.sku));
ok(untracked.length > 0 && untracked.every(p => getAvailableSizeCount(p) === null),
   `${untracked.length} inquiry-only pieces report unknown rather than zero`);
ok(untracked.every(p => buildLowStockBadge(p) === ''), 'inquiry-only pieces are never badged low-stock');

// The badge must mean something: sold-out gets no scarcity badge, and the
// wording has to agree with the number.
const soldOut = tracked.filter(p => getAvailableSizeCount(p) === 0);
ok(soldOut.every(p => buildLowStockBadge(p) === ''), `${soldOut.length} sold-out products carry no low-stock badge`);

const badged = tracked.filter(p => buildLowStockBadge(p) !== '');
ok(badged.every(p => getAvailableSizeCount(p) <= LOW_STOCK_SIZE_THRESHOLD),
   'nothing above the threshold is badged');
ok(badged.every(p => {
  const n = getAvailableSizeCount(p);
  return buildLowStockBadge(p).includes(`Only ${n} size${n === 1 ? '' : 's'} left`);
}), 'badge wording matches the real count, with correct singular/plural');

// Guard against the NEW-badge failure mode: a badge on most of the catalogue
// stops being a signal. 37% at threshold 2 today.
const share = badged.length / tracked.length;
ok(share < 0.5, `badge covers ${Math.round(share * 100)}% of stocked products, under the 50% noise line`);

console.log(failed ? `\n${failed} stock badge test(s) failed` : '\nAll stock badge tests passed');
process.exit(failed ? 1 : 0);
