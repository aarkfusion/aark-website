/**
 * The sitewide offer bar. Everything it shows comes from coupons.json, so these
 * tests drive it by serving different versions of that file.
 *
 * The ones that matter: it must retire itself when the offer ends (nobody should
 * have to remember to take it down), and it must not cover the fixed site header.
 *
 * Run:  npm run serve  (in another terminal), then  node tests/e2e/test-banner.mjs
 */
import { chromium } from 'playwright';
import { readFileSync } from 'node:fs';

const BASE = 'http://localhost:8080';
const real = JSON.parse(readFileSync('coupons.json', 'utf8'));
let passed = 0, failed = 0;
const ok = (label, cond, detail = '') => {
  if (cond) { console.log(`  ✅  ${label}`); passed++; }
  else { console.log(`  ❌  ${label}${detail ? '\n       → ' + detail : ''}`); failed++; }
};

const browser = await chromium.launch({ args: ['--no-sandbox'], executablePath: process.env.CHROME_PATH || undefined });

async function open(page_url, coupons, viewport = { width: 1280, height: 900 }) {
  const page = await browser.newPage({ viewport });
  await page.route('**/coupons.json*', r => r.fulfill({ json: coupons ?? real }));
  await page.route('**/api.aarkfusion.com/**', r => r.abort());
  await page.goto(BASE + page_url, { waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(1100);
  return page;
}
const probe = page => page.evaluate(() => {
  const bar = document.querySelector('.aark-promo');
  const hdr = document.querySelector('.header, .co-header');
  if (!bar) return { present: false };
  const b = bar.getBoundingClientRect(), h = hdr && hdr.getBoundingClientRect();
  return {
    present: true,
    text: bar.innerText.replace(/\s+/g, ' ').trim(),
    top: Math.round(b.top),
    height: Math.round(b.height),
    headerTop: h ? Math.round(h.top) : null,
    overlapsHeader: h ? h.top < b.bottom - 1 : false,
    codeChip: (bar.querySelector('.aark-promo__code') || {}).textContent || ''
  };
});

console.log('\n1. Homepage, offer running');
{
  const page = await open('/index.html');
  const r = await probe(page);
  ok('the bar is shown', r.present);
  ok('it is pinned to the very top', r.top === 0);
  ok('it names the offer', /10% off/.test(r.text), r.text);
  ok('it shows the featured code', r.codeChip.includes(real.featured), r.codeChip);
  ok('it shows a countdown', /\d+ (days|hours|minutes?) left/.test(r.text), r.text);
  ok('it does NOT cover the site header', r.overlapsHeader === false);
  ok('the header is pushed down by exactly the bar height', r.headerTop === r.height,
     `header ${r.headerTop} vs bar ${r.height}`);
  await page.close();
}

console.log('\n2. It retires itself');
{
  const expired = structuredClone(real);
  expired.coupons[real.featured].until = '2020-01-01';
  const page = await open('/index.html', expired);
  const r = await probe(page);
  ok('no bar once the end date has passed', !r.present);
  ok('and the header sits back at the top', await page.evaluate(
    () => Math.round(document.querySelector('.header').getBoundingClientRect().top) === 0));
  await page.close();
}
{
  const future = structuredClone(real);
  future.coupons[real.featured].from = '2099-01-01';
  const page = await open('/index.html', future);
  ok('no bar before the offer starts', !(await probe(page)).present);
  await page.close();
}
{
  const none = structuredClone(real);
  none.featured = '';
  const page = await open('/index.html', none);
  ok('no bar when nothing is featured (the off switch)', !(await probe(page)).present);
  await page.close();
}
{
  const bad = structuredClone(real);
  bad.featured = 'CODE_THAT_WAS_DELETED';
  const page = await open('/index.html', bad);
  ok('no bar when featured names a code that no longer exists', !(await probe(page)).present);
  await page.close();
}

console.log('\n3. Dismissing it');
{
  const page = await open('/index.html');
  await page.click('.aark-promo__x');
  await page.waitForTimeout(200);
  ok('it goes away when dismissed', !(await probe(page)).present);
  ok('the header returns to the top', await page.evaluate(
    () => Math.round(document.querySelector('.header').getBoundingClientRect().top) === 0));
  await page.reload({ waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(1100);
  ok('it stays dismissed on the next visit', !(await probe(page)).present);

  // a new promotion must get through an old dismissal
  const next = structuredClone(real);
  next.coupons[real.featured].until = '2027-03-31';
  await page.route('**/coupons.json*', r => r.fulfill({ json: next }));
  await page.reload({ waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(1100);
  ok('a new promotion reappears despite the old dismissal', (await probe(page)).present);
  await page.close();
}

console.log('\n4. Checkout and mobile');
{
  const page = await open('/checkout.html');
  const r = await probe(page);
  ok('the bar is on checkout too', r.present);
  ok('it does not cover the checkout header', r.overlapsHeader === false);
  await page.close();
}
{
  const page = await open('/index.html', null, { width: 390, height: 820 });
  const r = await probe(page);
  ok('it is shown on a phone', r.present);
  ok('it does not cover the header on a phone', r.overlapsHeader === false);
  ok('it wraps rather than overflowing', r.height <= 80, `height ${r.height}px`);
  await page.close();
}

await browser.close();
console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
