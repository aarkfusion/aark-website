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
// → { total, byRate: {5: ₹, 18: ₹} }
function cartGst(items, shipping) {
  const byRate = {};
  let topRate = 0;
  (items || []).forEach(i => {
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
