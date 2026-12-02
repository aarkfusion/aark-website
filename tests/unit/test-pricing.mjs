/**
 * assets/js/pricing.js (browser) must calculate GST exactly like backend/gst.py (emails).
 * Run: node tests/unit/test-pricing.mjs
 */
import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import vm from 'node:vm';

const ctx = {};
vm.createContext(ctx);
vm.runInContext(readFileSync('assets/js/pricing.js', 'utf8') + '\nthis.api = { getCartShipping, gstRateFor, cartGst };', ctx);
const { getCartShipping, gstRateFor, cartGst } = ctx.api;

let failed = 0;
const ok = (c, label) => { console.log(`  ${c ? '✓' : '✗'} ${label}`); if (!c) failed++; };

ok([1570, 2470, 2625, 2626, 2770, 2970].map(gstRateFor).join() === '5,5,5,18,18,18', 'slab boundary at ₹2,625 incl. GST');
ok(getCartShipping(2998) === 70 && getCartShipping(2999) === 0, 'shipping ₹70 below ₹2,999, free from ₹2,999');

const prices = JSON.parse(readFileSync('prices.json', 'utf8'));
const all = [...new Set(Object.values(prices).flatMap(r => Object.values(r)))];
const carts = [
  ...all.map(p => [{ price: p, qty: 1 }]),
  [{ price: 1970, qty: 2 }, { price: 3970, qty: 1 }],
  [{ price: 1570, qty: 1 }],
  [{ price: 2770, qty: 3 }, { price: 2470, qty: 1 }],
];
const js = carts.map(c => { const sub = c.reduce((s, i) => s + i.price * i.qty, 0); return cartGst(c, getCartShipping(sub)).total; });
const py = JSON.parse(execFileSync('python3', ['-c', `
import json, sys
sys.path.insert(0, 'backend')
import gst
carts = json.loads(sys.argv[1])
out = []
for c in carts:
    sub = sum(i['price'] * i['qty'] for i in c)
    ship = 0 if sub >= 2999 else 70
    out.append(gst.breakdown([{'sku': 'X', 'size': 'M', **i} for i in c], ship, 'Kerala', {'state': 'Telangana'})['totals']['tax'])
print(json.dumps(out))`, JSON.stringify(carts)]).toString());
const diffs = js.map((v, i) => Math.abs(v - py[i])).filter(d => d > 0.011);
ok(diffs.length === 0, `browser and server GST match on ${carts.length} carts (every catalog price + mixed carts)`);

console.log(failed ? `\n${failed} pricing test(s) FAILED` : '\nAll pricing tests passed');
process.exit(failed ? 1 : 0);
