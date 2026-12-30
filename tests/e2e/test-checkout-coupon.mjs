/**
 * Offer codes at checkout, with the backend stubbed (no network, no money).
 *   1. Backend that cannot price codes → the box never appears
 *   2. Backend that can                → apply, see the discount, send the code
 *   3. A code the cart doesn't qualify for → refused in the page, nothing discounted
 *   4. A printed card's ?code= link    → prefilled and applied on arrival
 *
 * The first case is the important one: a storefront deployed ahead of its backend must
 * not offer a discount the server would ignore and then charge in full.
 *
 * Run:  npm run serve   (in another terminal), then  node tests/e2e/test-checkout-coupon.mjs
 */
import { chromium } from 'playwright';
import { readFileSync } from 'node:fs';

const BASE = 'http://localhost:8080';
const API = 'https://api.aarkfusion.com';
const CFG = { enabled: true, key_id: 'rzp_test_x', mode: 'test' };
let passed = 0, failed = 0;
const ok = (label, cond, detail = '') => {
  if (cond) { console.log(`  ✅  ${label}`); passed++; }
  else { console.log(`  ❌  ${label}${detail ? '\n       → ' + detail : ''}`); failed++; }
};

async function open({ coupons, query = '' }) {
  const browser = await chromium.launch({ args: ['--no-sandbox'], executablePath: process.env.CHROME_PATH || undefined });
  const page = await browser.newPage();
  const calls = [];
  await page.route('**/*', (route) => {
    const url = route.request().url();
    if (url.startsWith(BASE)) return route.continue();
    if (url === API + '/payment-config') {
      const body = { razorpay: CFG };            // an older backend simply omits the flag
      if (coupons) body.coupons = true;
      return route.fulfill({ json: body });
    }
    if (url === API + '/create-order') {
      calls.push(JSON.parse(route.request().postData()));
      // 409 stops the flow here: this test is about the code reaching the server
      return route.fulfill({ status: 409, json: { error: 'stop here' } });
    }
    if (url.startsWith('https://checkout.razorpay.com/'))
      return route.fulfill({ contentType: 'application/javascript',
                             body: 'window.Razorpay=function(){this.on=function(){};this.open=function(){}};' });
    return route.abort();
  });
  await page.goto(BASE + '/index.html', { waitUntil: 'domcontentloaded' });
  // a cart over ₹5,000 so NEWYEAR500 qualifies
  const item = await page.evaluate(async () => {
    const inv = await (await fetch('inventory.json')).json();
    const prices = await (await fetch('prices.json')).json();
    for (const [sku, row] of Object.entries(inv)) for (const [size, q] of Object.entries(row))
      if (size !== 'price' && q >= 5 && prices[sku] && prices[sku][size] >= 1100) return { sku, size, price: prices[sku][size] };
  });
  await page.evaluate((it) => localStorage.setItem('aark_cart', JSON.stringify([
    { sku: it.sku, name: 'Test piece', price: it.price, qty: 5, selectedSize: it.size, image: '' }])), item);
  await page.goto(BASE + '/checkout.html' + query, { waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(900);
  return { browser, page, calls, subtotal: item.price * 5 };
}

const num = s => Number(String(s).replace(/[^\d]/g, ''));

console.log('\n1. Backend that cannot price offer codes');
{
  const { browser, page } = await open({ coupons: false });
  ok('the code box is hidden, so no discount is ever promised', await page.isHidden('#couponBox'));
  await browser.close();
}

console.log('\n2. Backend that can');
{
  // ?paytest=1: test keys only reveal the online button for us, not for customers
  const { browser, page, calls, subtotal } = await open({ coupons: true, query: '?paytest=1' });
  ok('the code box appears', await page.isVisible('#couponBox'));
  const before = num(await page.textContent('#summaryTotal'));
  await page.fill('#couponInput', 'NEWYEAR500');
  await page.click('#couponApply');
  await page.waitForTimeout(250);
  ok('the applied code is shown with its offer', (await page.textContent('#couponOnText')).includes('NEWYEAR500'));
  ok('the input row collapses once a code is applied', await page.isHidden('#couponEntry'));
  ok('a discount row appears for ₹500', num(await page.textContent('#summaryDiscount')) === 500);
  ok(`the total drops by exactly ₹500 (₹${before} → ₹${before - 500})`,
     num(await page.textContent('#summaryTotal')) === before - 500);
  ok('subtotal is left untouched', num(await page.textContent('#summarySubtotal')) === subtotal);

  await page.fill('#fieldName', 'Asha Rao'); await page.fill('#fieldEmail', 'asha@example.com');
  await page.fill('#fieldPhone', '9876543210'); await page.fill('#fieldAddr1', '1 Lake Road');
  await page.fill('#fieldCity', 'Hyderabad'); await page.selectOption('#fieldState', { index: 1 });
  await page.fill('#fieldPin', '500001');
  await page.click('text=Proceed to Payment'); await page.waitForTimeout(700);
  await page.click('#gatewayPayBtn');
  await page.waitForTimeout(900);
  ok('the code is sent to /create-order for the server to re-check',
     calls.length > 0 && calls[0].coupon === 'NEWYEAR500', JSON.stringify(calls[0] || {}).slice(0, 120));

  await page.click('#couponRemove').catch(() => {});
  await page.waitForTimeout(200);
  ok('removing the code restores the full total', num(await page.textContent('#summaryTotal')) === before);
  await browser.close();
}

console.log('\n3. A code this cart does not qualify for');
{
  const { browser, page } = await open({ coupons: true });
  const before = num(await page.textContent('#summaryTotal'));
  await page.fill('#couponInput', 'NOSUCHCODE');
  await page.click('#couponApply');
  await page.waitForTimeout(250);
  ok('the page explains why', (await page.textContent('#couponMsg')).includes('not a valid code'));
  ok('nothing is discounted', num(await page.textContent('#summaryTotal')) === before);
  ok('the discount row stays hidden', await page.isHidden('#summaryDiscountRow'));
  await browser.close();
}

console.log('\n4. A printed card link');
{
  const { browser, page } = await open({ coupons: true, query: '?code=newyear10' });
  ok('?code= is applied on arrival, in any case', (await page.textContent('#couponOnText')).includes('NEWYEAR10'));
  ok('NEWYEAR10 ships free', /free/i.test(await page.textContent('#summaryShipping')));
  await browser.close();
}

console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
