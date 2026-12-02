// ── AARK Sales — Central Configuration ───────────────────────────────────
// Edit ONLY this file to run a sale. All sale components (cart coupon box, checkout,
// sticky bar) read from here. With SALE_ENABLED = false no sale UI is shown and the
// coupon box is hidden; the shipping rules below always apply.
//
// To run the next sale: set SALE_ENABLED = true, fill in the code / discount / dates,
// and add <script src="assets/js/sale/stickyBar.js"></script> before </body> in index.html,
// aark-website.html and checkout.html if you want the countdown bar.

/* eslint-disable no-unused-vars */

const SALE_ENABLED                = false;
const SALE_COUPON_CODE            = '';
const SALE_DISCOUNT_PERCENT       = 0;   // store-wide
const SALE_COMBO_DISCOUNT_PERCENT = 0;   // combo items
const SALE_START            = new Date('2000-01-01T00:00:00+05:30');
const SALE_END              = new Date('2000-01-01T00:00:00+05:30');
const SHIPPING_FLAT         = 70;    // ₹70 flat when below free-shipping threshold
const SHIPPING_FREE_AT      = 2999;  // cart subtotal ≥ ₹2,999 → free shipping (matches site text)
