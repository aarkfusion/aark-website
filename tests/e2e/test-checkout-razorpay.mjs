/**
 * Checkout payment flows, with the backend and Razorpay stubbed (no network, no money).
 *   1. No keys on the server        → manual UPI (QR + UTR), as today
 *   2. Test keys, normal visitor    → manual UPI (test checkout is hidden from customers)
 *   3. Test keys + ?paytest=1       → Razorpay button → pop-up → verify → success screen
 *   4. Live keys, create-order fails → error with a "pay by UPI QR instead" fallback
 *
 * Run:  npm run serve   (in another terminal), then  node tests/e2e/test-checkout-razorpay.mjs
 */
import { chromium } from 'playwright';

const BASE = 'http://localhost:8080';
const API = 'https://aark-backend-dkn9.onrender.com';
let passed = 0, failed = 0;
function ok(label, cond, detail = '') {
  if (cond) { console.log(`  ✅  ${label}`); passed++; }
  else { console.log(`  ❌  ${label}${detail ? '\n       → ' + detail : ''}`); failed++; }
}

// A stand-in for checkout.js: "pays" immediately and calls the handler
const FAKE_RAZORPAY = `
  window.Razorpay = function (opts) {
    window.__rzpOpts = opts;
    this.on = function () {};
    this.open = function () {
      setTimeout(function () {
        opts.handler({ razorpay_order_id: opts.order_id, razorpay_payment_id: 'pay_TEST1', razorpay_signature: 'sig' });
      }, 50);
    };
  };`;

async function run({ config, createStatus = 200, query = '' }) {
  const browser = await chromium.launch({ args: ['--no-sandbox'], executablePath: process.env.CHROME_PATH || undefined });
  const page = await browser.newPage();
  const calls = [];
  await page.route('**/*', (route) => {
    const url = route.request().url();
    if (url.startsWith(BASE)) return route.continue();
    if (url === API + '/payment-config') return route.fulfill({ json: { razorpay: config } });
    if (url === API + '/create-order') {
      calls.push(['create', JSON.parse(route.request().postData())]);
      return createStatus === 200
        ? route.fulfill({ json: { order_id: 'AARK-20261202-123456', razorpay_order_id: 'order_ABC', amount: 999900,
                                  currency: 'INR', key_id: config.key_id, total: 9999, subtotal: 9999, shipping: 0, lines: [], mode: config.mode } })
        : route.fulfill({ status: createStatus, json: { error: 'SC026 (XS) has just sold out.' } });
    }
    if (url === API + '/verify-payment') {
      calls.push(['verify', JSON.parse(route.request().postData())]);
      return route.fulfill({ json: { success: true, order_id: 'AARK-20261202-123456', payment_id: 'pay_TEST1' } });
    }
    if (url.startsWith('https://checkout.razorpay.com/')) return route.fulfill({ contentType: 'application/javascript', body: FAKE_RAZORPAY });
    return route.abort();
  });

  await page.goto(BASE + '/index.html', { waitUntil: 'domcontentloaded' });
  const item = await page.evaluate(async () => {
    const inv = await (await fetch('inventory.json')).json();
    const prices = await (await fetch('prices.json')).json();
    for (const [sku, row] of Object.entries(inv)) for (const [size, q] of Object.entries(row))
      if (size !== 'price' && q > 0 && prices[sku] && prices[sku][size]) return { sku, size, price: prices[sku][size] };
  });
  await page.evaluate((it) => localStorage.setItem('aark_cart', JSON.stringify([
    { sku: it.sku, name: 'Test piece', price: it.price, qty: 1, selectedSize: it.size, image: '' }])), item);

  await page.goto(BASE + '/checkout.html' + query, { waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(800);
  await page.fill('#fieldName', 'Asha Rao');
  await page.fill('#fieldEmail', 'asha@example.com');
  await page.fill('#fieldPhone', '9876543210');
  await page.fill('#fieldAddr1', '1 Lake Road');
  await page.fill('#fieldCity', 'Hyderabad');
  await page.selectOption('#fieldState', { index: 1 });
  await page.fill('#fieldPin', '500001');
  await page.click('text=Proceed to Payment');
  await page.waitForTimeout(600);
  return { browser, page, calls, item };
}

const visible = (page, sel) => page.locator(sel).isVisible();

console.log('\n1. No keys on the server');
{
  const { browser, page } = await run({ config: { enabled: false, key_id: '', mode: 'test' } });
  ok('manual UPI (QR + UTR) is shown', await visible(page, '#utrInput') && await visible(page, '.qr-container'));
  ok('no online payment button', !(await visible(page, '#gatewayPayBtn')));
  await browser.close();
}

console.log('\n2. Test keys, normal visitor');
{
  const { browser, page } = await run({ config: { enabled: true, key_id: 'rzp_test_x', mode: 'test' } });
  ok('test checkout is hidden from real customers', !(await visible(page, '#gatewayPayBtn')) && await visible(page, '#utrInput'));
  await browser.close();
}

console.log('\n3. Test keys + ?paytest=1');
{
  const { browser, page, calls, item } = await run({ config: { enabled: true, key_id: 'rzp_test_x', mode: 'test' }, query: '?paytest=1' });
  ok('"Pay securely" button is shown', await visible(page, '#gatewayPayBtn'));
  ok('manual UTR box is hidden', !(await visible(page, '#utrInput')));
  ok('test-mode notice is shown', await visible(page, '#gwTestBadge'));
  await page.click('#gatewayPayBtn');
  await page.waitForSelector('#successScreen.show', { timeout: 5000 }).catch(() => {});
  const create = calls.find((c) => c[0] === 'create');
  ok('create-order gets SKU/size/qty and no price', create && create[1].cart_items[0].sku === item.sku && !('price' in create[1].cart_items[0]));
  ok('customer details are sent', create && create[1].customer.email === 'asha@example.com' && create[1].customer.address.includes('500001'));
  const opts = await page.evaluate(() => window.__rzpOpts);
  ok('pop-up opens with the server order and amount', opts && opts.order_id === 'order_ABC' && opts.amount === 999900);
  ok('pop-up is prefilled with +91 phone', opts && opts.prefill.contact === '+919876543210');
  ok('payment is sent to /verify-payment', calls.some((c) => c[0] === 'verify' && c[1].razorpay_payment_id === 'pay_TEST1'));
  ok('success screen shows the server order ID', (await page.textContent('#successOrderId')) === 'AARK-20261202-123456');
  ok('success text says payment is confirmed', (await page.textContent('#successSubtitle')).includes('payment is confirmed'));
  ok('server price change is shown before paying (₹9,999)', (await page.textContent('#summaryTotal')) === '₹9,999');
  ok('test payment does not deduct local stock', await page.evaluate(() => !localStorage.getItem('aark_confirmed_deductions')));
  await browser.close();
}

console.log('\n4. Live keys, create-order refused');
{
  const { browser, page } = await run({ config: { enabled: true, key_id: 'rzp_live_x', mode: 'live' }, createStatus: 409 });
  ok('live keys show the button without ?paytest', await visible(page, '#gatewayPayBtn'));
  ok('no test notice in live mode', !(await visible(page, '#gwTestBadge')));
  await page.click('#gatewayPayBtn');
  await page.waitForSelector('#gwError.show', { timeout: 5000 }).catch(() => {});
  ok('server reason is shown', (await page.textContent('#gwErrorMsg')).includes('sold out'));
  await page.click('#gwManualLink');
  ok('"Pay by UPI QR instead" reveals the manual flow', await visible(page, '#utrInput') && await visible(page, '.qr-container'));
  await browser.close();
}

console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
