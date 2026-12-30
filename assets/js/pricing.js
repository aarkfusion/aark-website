// ── AARK pricing rules: shipping + GST (shared by index.html and checkout.html) ──
// backend/gst.py applies the same GST rules to orders; keep the two in step.
//
// GST (India, apparel, from 22 Sep 2025), applied per piece:
//   taxable value up to ₹2,500 → 5%, above ₹2,500 → 18%.
// Site prices are GST-INCLUSIVE (consumer prices must include all taxes), so the
// taxable value is worked back from the price: at 5% it is price ÷ 1.05.
//   price ≤ ₹2,625 → 5%,  price > ₹2,625 → 18%.
// Shipping charged with the goods is taxed at the goods' rate (the highest rate in
// the order when it mixes slabs).

/* eslint-disable no-unused-vars */

const SHIPPING_FLAT    = 70;    // ₹70 flat when below the free-shipping threshold
const SHIPPING_FREE_AT = 2999;  // cart subtotal ≥ ₹2,999 → free shipping (matches site text)

const GST_LOW_RATE     = 5;
const GST_HIGH_RATE    = 18;
const GST_PIECE_LIMIT  = 2500;  // taxable value per piece, excluding GST

function getCartShipping(subtotal) {
  return subtotal >= SHIPPING_FREE_AT ? 0 : SHIPPING_FLAT;
}

// GST rate (%) for one piece at a GST-inclusive price
function gstRateFor(unitPrice) {
  return (Number(unitPrice) || 0) * 100 / (100 + GST_LOW_RATE) <= GST_PIECE_LIMIT ? GST_LOW_RATE : GST_HIGH_RATE;
}

// GST contained in a GST-inclusive amount, rounded to paise
function gstIncluded(amount, rate) {
  return Math.round((amount - amount * 100 / (100 + rate)) * 100) / 100;
}

// GST contained in a cart: items [{price, qty}] (GST-inclusive), shipping in ₹
// An order-level discount is spread across the lines first, so the tax follows the
// discounted taxable value and the per-piece slab is judged on the discounted price.
// → { total, byRate: {5: ₹, 18: ₹} }
function cartGst(items, shipping, discount) {
  const byRate = {};
  let topRate = 0;
  (discount ? apportionDiscount(items, discount) : (items || [])).forEach(i => {
    const rate = gstRateFor(i.price);
    topRate = Math.max(topRate, rate);
    byRate[rate] = (byRate[rate] || 0) + gstIncluded((Number(i.price) || 0) * (i.qty || 0), rate);
  });
  if (shipping > 0 && topRate) byRate[topRate] = (byRate[topRate] || 0) + gstIncluded(shipping, topRate);
  let total = 0;
  Object.keys(byRate).forEach(r => { byRate[r] = Math.round(byRate[r] * 100) / 100; total += byRate[r]; });
  return { total: Math.round(total * 100) / 100, byRate };
}

// ₹1,234.50 style (2 decimals only when there are paise)
function formatINRPaise(n) {
  const v = Math.round((Number(n) || 0) * 100) / 100;
  return '₹' + v.toLocaleString('en-IN', { minimumFractionDigits: v % 1 ? 2 : 0, maximumFractionDigits: 2 });
}

// ── Offer codes ────────────────────────────────────────────────────────────
// Definitions live in coupons.json (published next to prices.json) so codes and
// dates can change with a push. backend/coupons.py applies the identical rules;
// the server is authoritative — anything worked out here is only what we show.
//
// GST and a discount: a discount shown on the invoice reduces the taxable value
// (CGST Act s.15(3)(a)), so the discount is apportioned across the lines and the
// per-piece slab is then judged on the discounted price. The free-shipping
// threshold is tested on the subtotal BEFORE the discount, so applying a code can
// never make shipping reappear.

let COUPONS = {};                       // code → definition, loaded from coupons.json
function setCoupons(defs) { COUPONS = defs || {}; }

// Today in IST (yyyy-mm-dd) — offers are dated in the seller's own timezone
function istToday(now) {
  const d = now ? new Date(now) : new Date();
  return new Date(d.getTime() + (5 * 60 + 30) * 60000).toISOString().slice(0, 10);
}

function countPieces(items) {
  return (items || []).reduce((n, i) => n + (Number(i.qty) || 0), 0);
}

function cartSubtotal(items) {
  return (items || []).reduce((s, i) => s + (Number(i.price) || 0) * (Number(i.qty) || 0), 0);
}

// → { ok, code, def, discount, freeShipping, error }
function checkCoupon(rawCode, items, coupons, today) {
  const code = String(rawCode || '').trim().toUpperCase();
  const defs = coupons || COUPONS;
  const out = { ok: false, code, def: null, discount: 0, freeShipping: false, error: '' };
  if (!code) return out;                 // no code is not an error (matches coupons.py)
  const def = defs[code];
  if (!def) { out.error = `${code} is not a valid code.`; return out; }

  const day = today || istToday();
  if (def.from && day < def.from)   { out.error = `${code} is not active yet.`; return out; }
  if (def.until && day > def.until) { out.error = `${code} expired on ${def.until}.`; return out; }

  const subtotal = cartSubtotal(items);
  if (def.minItems && countPieces(items) < def.minItems) {
    out.error = `${code} needs at least ${def.minItems} pieces in your bag.`; return out;
  }
  if (def.minSubtotal && subtotal < def.minSubtotal) {
    out.error = `${code} applies to orders of ${formatINRPaise(def.minSubtotal)} or more.`; return out;
  }

  out.def = def;
  out.discount = couponDiscount(def, subtotal);
  out.freeShipping = !!def.freeShipping;
  out.ok = out.discount > 0 || out.freeShipping;
  if (!out.ok) out.error = `${code} gives nothing on this order.`;
  return out;
}

// Whole rupees, capped by maxDiscount (if set) and never more than the subtotal
function couponDiscount(def, subtotal) {
  if (!def) return 0;
  let raw = def.type === 'percent'
    ? Math.round((Number(subtotal) || 0) * (Number(def.value) || 0) / 100)
    : Math.round(Number(def.value) || 0);
  if (def.maxDiscount) raw = Math.min(raw, Number(def.maxDiscount) || 0);
  return Math.max(0, Math.min(raw, Math.floor(Number(subtotal) || 0)));
}

// Spread an order-level discount across the lines, in paise, so the parts add up
// to it exactly. Returns copies with a discounted (possibly fractional) price.
function apportionDiscount(items, discount) {
  const list = (items || []).map(i => ({ ...i }));
  const subtotal = cartSubtotal(list);
  const d = Math.max(0, Math.min(Number(discount) || 0, subtotal));
  if (!d || !subtotal) return list;
  const cuts = list.map(i => Math.round(d * 100 * ((Number(i.price) || 0) * (Number(i.qty) || 0)) / subtotal));
  // hand any rounding remainder to the biggest line
  let drift = Math.round(d * 100) - cuts.reduce((a, b) => a + b, 0);
  if (drift) {
    let big = 0;
    list.forEach((i, n) => {
      if ((Number(i.price) || 0) * (Number(i.qty) || 0) > (Number(list[big].price) || 0) * (Number(list[big].qty) || 0)) big = n;
    });
    cuts[big] += drift;
  }
  list.forEach((i, n) => {
    const qty = Number(i.qty) || 1;
    i.price = Math.max(0, ((Number(i.price) || 0) * qty * 100 - cuts[n]) / 100 / qty);
  });
  return list;
}

// One place that prices a cart, with or without a code — used by the bag and checkout.
function priceCart(items, coupon) {
  const subtotal = cartSubtotal(items);
  const c = coupon && coupon.ok ? coupon : null;
  const discount = c ? Math.min(c.discount, subtotal) : 0;
  // threshold judged before the discount, so a code never brings shipping back
  const shipping = c && c.freeShipping ? 0 : getCartShipping(subtotal);
  const total = Math.max(0, subtotal - discount + shipping);
  return {
    subtotal, discount, shipping, total,
    code: c ? c.code : '', label: c && c.def ? c.def.label : '',
    gst: cartGst(items, shipping, discount),
  };
}
