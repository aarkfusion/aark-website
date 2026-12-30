/**
 * Offer codes: the rules in coupons.json, the maths in assets/js/pricing.js, and
 * that backend/coupons.py agrees with it exactly — the browser and the server must
 * never disagree about what a customer pays.
 * Run: node tests/unit/test-coupons.mjs
 */
import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import vm from 'node:vm';

const ctx = {};
vm.createContext(ctx);
vm.runInContext(
  readFileSync('assets/js/pricing.js', 'utf8') +
  '\nthis.api = { checkCoupon, priceCart, apportionDiscount, couponDiscount, cartGst, gstRateFor, istToday };',
  ctx);
const { checkCoupon, priceCart, apportionDiscount, cartGst, gstRateFor, istToday } = ctx.api;

const defs = JSON.parse(readFileSync('coupons.json', 'utf8')).coupons;
const DAY = '2027-01-05';                       // inside every offer window
let failed = 0;
const ok = (c, label) => { console.log(`  ${c ? '✓' : '✗'} ${label}`); if (!c) failed++; };
const price = (items, code, day = DAY) => priceCart(items, checkCoupon(code, items, defs, day));
const err   = (items, code, day = DAY) => checkCoupon(code, items, defs, day).error;

console.log('coupons.json');
ok(['NEWYEAR500', 'NEWYEAR300', 'NEWYEAR10', 'NEWYEAR2027'].every(c => defs[c]), 'all four printed codes exist');
ok(Object.values(defs).every(d => ['flat', 'percent'].includes(d.type) && d.value > 0 && d.until),
   'every code has a type, a value and an end date');
ok(Object.values(defs).every(d => d.until === '2027-01-31'), 'all expire 31 Jan 2027, as printed');
ok(JSON.stringify({ ...defs.NEWYEAR10, label: '' }) === JSON.stringify({ ...defs.NEWYEAR2027, label: '' }),
   'NEWYEAR10 and NEWYEAR2027 are the same offer (gift-card holders are not short-changed)');

console.log('\nthe printed rules');
ok(price([{ price: 5200, qty: 1 }], 'NEWYEAR500').total === 4700, 'NEWYEAR500: ₹5,200 → ₹4,700, as on the card');
ok(/5,000 or more/.test(err([{ price: 4000, qty: 1 }], 'NEWYEAR500')), 'NEWYEAR500 refused below ₹5,000');
ok(price([{ price: 1500, qty: 2 }], 'NEWYEAR300').discount === 300, 'NEWYEAR300: ₹300 off two pieces');
ok(/at least 2 pieces/.test(err([{ price: 3000, qty: 1 }], 'NEWYEAR300')), 'NEWYEAR300 needs 2 pieces');
ok(price([{ price: 1170, qty: 2 }], 'NEWYEAR2027').discount === 234, 'NEWYEAR2027: 10% of ₹2,340');
ok(price([{ price: 570, qty: 2 }], 'NEWYEAR10').shipping === 0, 'NEWYEAR10 carries free shipping');

console.log('\nthe ₹750 ceiling on the percentage codes');
ok(price([{ price: 7500, qty: 1 }], 'NEWYEAR2027').discount === 750, 'at ₹7,500 the 10% and the cap coincide');
ok(price([{ price: 7490, qty: 1 }], 'NEWYEAR2027').discount === 749, 'just below the crossover it is still a true 10%');
ok(price([{ price: 20000, qty: 1 }], 'NEWYEAR2027').discount === 750, 'a ₹20,000 basket gives back ₹750, not ₹2,000');
ok(price([{ price: 20000, qty: 1 }], 'NEWYEAR10').discount === 750, 'the ceiling applies to the printed-card code too');
ok(defs.NEWYEAR10.maxDiscount === defs.NEWYEAR2027.maxDiscount, 'both 10% codes share one ceiling');
ok(/750/.test(defs.NEWYEAR2027.label), 'the label states the ceiling, so the checkout shows it');
ok(price([{ price: 5000, qty: 1 }], 'NEWYEAR500').discount === 500, 'a flat code is untouched by the ceiling logic');

console.log('\nthe holes that were closed');
ok(/2,500 or more/.test(err([{ price: 570, qty: 2 }], 'NEWYEAR300')),
   'NEWYEAR300 cannot pay 26% on two ₹570 kids pieces (₹2,500 floor)');
ok(price([{ price: 1550, qty: 2 }], 'NEWYEAR300').shipping === 0,
   'a discount never makes shipping reappear (₹3,100 − ₹300 stays free)');
ok(price([{ price: 900, qty: 1 }], 'NEWYEAR10').total === 810,
   'percentage discount on a small order: ₹900 → ₹810, free shipping');
ok(priceCart([{ price: 100, qty: 1 }], { ok: true, code: 'X', discount: 9999, def: null }).total >= 0,
   'an oversized discount can never make a total negative');

console.log('\ndates and bad input');
ok(err([{ price: 5200, qty: 1 }], 'NEWYEAR500', '2027-02-01').includes('expired'), 'expired the day after 31 Jan');
ok(err([{ price: 5200, qty: 1 }], 'NEWYEAR500', '2026-12-01').includes('not active'), 'not active before it starts');
ok(err([{ price: 5200, qty: 1 }], 'XMAS99').includes('not a valid code'), 'unknown code refused');
ok(checkCoupon('  newyear10 ', [{ price: 5200, qty: 1 }], defs, DAY).ok, 'codes are trimmed and case-insensitive');
ok(!checkCoupon('', [{ price: 100, qty: 1 }], defs, DAY).ok && !checkCoupon('', [], defs, DAY).error,
   'an empty code is simply no code, not an error');
ok(/^\d{4}-\d{2}-\d{2}$/.test(istToday()), 'istToday() returns an IST calendar date');

console.log('\ndiscount and GST');
const ap = apportionDiscount([{ price: 2700, qty: 1 }, { price: 1000, qty: 3 }], 500);
ok(Math.abs(ap.reduce((s, i) => s + i.price * i.qty, 0) - 5200) < 0.005, 'apportioned lines add back to the discounted subtotal');
ok(gstRateFor(2700) === 18 && gstRateFor(ap[0].price) === 5, 'the slab follows the discounted price (s.15(3)(a))');
const noDisc = cartGst([{ price: 1170, qty: 2 }], 0);
const disc   = cartGst([{ price: 1170, qty: 2 }], 0, 234);
ok(disc.total < noDisc.total, 'a discount lowers the GST charged, not just the total');
ok(cartGst([{ price: 1170, qty: 2 }], 0, 0).total === noDisc.total, 'a zero discount changes nothing');

console.log('\nbrowser and server agree');
const carts = [];
let seed = 11;
const rnd = n => (seed = (seed * 1103515245 + 12345) % 2147483648) % n;
const tags = [570, 870, 1170, 1470, 1770, 2470, 2670, 2970, 4670, 4970, 9900];
for (let i = 0; i < 300; i++) {
  const lines = Array.from({ length: 1 + rnd(3) }, (_, n) =>
    ({ sku: `S${n}`, size: 'M', qty: 1 + rnd(3), price: tags[rnd(tags.length)] }));
  const code = ['NEWYEAR500', 'NEWYEAR300', 'NEWYEAR10', 'NEWYEAR2027', 'BOGUS', ''][rnd(6)];
  carts.push({ lines, code, day: ['2026-12-28', '2026-12-30', '2027-01-31', '2027-02-01'][rnd(4)] });
}
const js = carts.map(c => {
  const r = checkCoupon(c.code, c.lines, defs, c.day);
  const d = r.ok ? r.discount : 0;
  return { d, ok: r.ok, ap: apportionDiscount(c.lines, d).map(l => Math.round(l.price * 1e4) / 1e4) };
});
const py = JSON.parse(execFileSync('python3', ['-c', `
import json, sys
sys.path.insert(0, 'backend')
import coupons
defs = json.load(open('coupons.json'))['coupons']
out = []
for c in json.load(sys.stdin):
    r = coupons.check(c['code'], c['lines'], defs, c['day'])
    d = r['discount'] if r['ok'] else 0
    out.append({'d': d, 'ok': r['ok'],
                'ap': [round(l['price'], 4) for l in coupons.apportion(c['lines'], d)]})
json.dump(out, sys.stdout)
`], { input: JSON.stringify(carts), encoding: 'utf8' }));
const same = js.filter((v, i) => JSON.stringify(v) === JSON.stringify(py[i])).length;
ok(same === carts.length, `pricing.js and coupons.py agree on all ${carts.length} carts (${same} matched)`);

console.log(failed ? `\n${failed} coupon test(s) failed` : '\nAll coupon tests passed');
process.exit(failed ? 1 : 0);
