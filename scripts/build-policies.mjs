#!/usr/bin/env node
/**
 * Generates the legal/policy pages from backend/business.json:
 *   terms.html  privacy.html  refund-policy.html  shipping-policy.html  contact.html
 *
 * Seller details live in ONE place (backend/business.json, also used by the order
 * emails). Edit the wording below, or the JSON, then run:  npm run policies
 * tests/unit/test_policies.py checks the committed pages match this output.
 *
 * Required by the Consumer Protection (E-Commerce) Rules 2020 (seller legal name,
 * address, GSTIN, customer care and grievance officer with 48-hour acknowledgement
 * and 1-month resolution; return/refund/exchange/delivery terms; country of origin)
 * and by Razorpay's website review (Terms, Privacy, Refund, Shipping, Contact).
 */
import { readFileSync, writeFileSync } from 'node:fs';

const B = JSON.parse(readFileSync('backend/business.json', 'utf8'));
const CC = B.customer_care, GO = B.grievance_officer;
const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const seller = `${esc(B.trade_name)} (${esc(B.business_type)}, proprietor ${esc(B.legal_name)})`;
const wa = `https://wa.me/${CC.whatsapp}`;

const PAGES = [
  { file: 'terms.html',           nav: 'Terms',    title: 'Terms &amp; Conditions' },
  { file: 'privacy.html',         nav: 'Privacy',  title: 'Privacy Policy' },
  { file: 'refund-policy.html',   nav: 'Returns &amp; Refunds', title: 'Returns, Exchanges, Cancellations &amp; Refunds' },
  { file: 'shipping-policy.html', nav: 'Shipping', title: 'Shipping &amp; Delivery Policy' },
  { file: 'contact.html',         nav: 'Contact',  title: 'Contact Us &amp; Grievance Redressal' },
];

const sellerBlock = `
  <div class="pol-card">
    <p><strong>Seller:</strong> ${seller}</p>
    <p><strong>Registered address:</strong> ${esc(B.address)}</p>
    <p><strong>GSTIN:</strong> ${esc(B.gstin)}</p>
    <p><strong>Website:</strong> <a href="${esc(B.website)}">${esc(B.website.replace(/^https?:\/\//, ''))}</a></p>
  </div>`;

const grievanceBlock = `
  <div class="pol-card">
    <p><strong>Grievance Officer:</strong> ${esc(GO.name)}, ${esc(GO.designation)}</p>
    <p><strong>Email:</strong> <a href="mailto:${esc(GO.email)}">${esc(GO.email)}</a> &nbsp;·&nbsp; <strong>Phone:</strong> <a href="tel:${esc(GO.phone.replace(/\s/g, ''))}">${esc(GO.phone)}</a></p>
    <p><strong>Address:</strong> ${esc(B.address)}</p>
    <p>We acknowledge every complaint within <strong>48 hours</strong> and resolve it within <strong>one month</strong> of receiving it.</p>
  </div>`;

const BODY = {
  'terms.html': `
  <p>These terms apply to every purchase made on ${esc(B.website.replace(/^https?:\/\//, ''))} (the "website") and through our WhatsApp and Instagram ordering. By placing an order you agree to them. Please also read our <a href="refund-policy.html">Returns &amp; Refunds</a>, <a href="shipping-policy.html">Shipping</a> and <a href="privacy.html">Privacy</a> policies, which form part of these terms.</p>

  <h2>1. Who we are</h2>${sellerBlock}

  <h2>2. Products</h2>
  <ul>
    <li>Our garments are handloom and handcrafted, made in our own unit in Hyderabad. <strong>Country of origin: India.</strong></li>
    <li>Handloom and hand-printed fabrics carry small irregularities in weave, print and colour. These are part of the craft, not defects.</li>
    <li>Colours can look slightly different on screen than in person, depending on your device and the lighting in our photos.</li>
    <li>Sizes follow the <a href="index.html#sizechart">Size Chart</a>.</li>
  </ul>

  <h2>3. Prices and taxes</h2>
  <ul>
    <li>All prices are in Indian Rupees and <strong>include GST</strong>. The GST amount is shown at checkout and in your order email.</li>
    <li>Shipping is ₹70 per order, and free on orders of ₹2,999 or more. It is shown before you pay.</li>
    <li>If a price on the website is clearly wrong because of a technical or typing error, we may cancel the order and refund you in full.</li>
  </ul>

  <h2>4. Orders and payment</h2>
  <ul>
    <li>An order is confirmed once your payment is received. You get an order ID on screen and by email.</li>
    <li>Online payments are processed by Razorpay (cards, UPI, net banking, wallets). We never see or store your card details. UPI payments made directly to us are confirmed after we verify the transaction reference.</li>
    <li>We may cancel an order if the item is out of stock or the payment cannot be verified. In that case you get a full refund.</li>
  </ul>

  <h2>5. Cancellation, returns and refunds</h2>
  <p>See our <a href="refund-policy.html">Returns, Exchanges, Cancellations &amp; Refunds policy</a>. We do not charge any cancellation fee.</p>

  <h2>6. Custom stitching</h2>
  <p>Custom-stitched orders are made to the measurements you give us. They take an additional 3–5 business days and cannot be exchanged for size, but are covered for defects like any other order.</p>

  <h2>7. Intellectual property</h2>
  <p>All designs, photos, text and the AARK name and logo on this website belong to ${esc(B.trade_name)}. Please do not copy or reuse them without our written permission.</p>

  <h2>8. Liability</h2>
  <p>Nothing in these terms limits your rights as a consumer under the Consumer Protection Act, 2019. Beyond those rights, our liability for any order is limited to the amount you paid for it.</p>

  <h2>9. Governing law and disputes</h2>
  <p>These terms are governed by the laws of India. Please contact our Grievance Officer first. We will try to resolve every issue with you directly. Courts at Hyderabad, Telangana have jurisdiction, without affecting your right to approach any consumer commission available to you. You can also contact the National Consumer Helpline on 1915 or at consumerhelpline.gov.in.</p>

  <h2>10. Contact and grievances</h2>${grievanceBlock}`,

  'privacy.html': `
  <p>This policy explains what personal information ${esc(B.trade_name)} collects when you shop with us, why, and how we protect it. We follow applicable Indian law, including the Information Technology Act, 2000 and the Digital Personal Data Protection Act, 2023.</p>

  <h2>What we collect</h2>
  <ul>
    <li><strong>Order details:</strong> your name, email address, mobile number, delivery address, the items you order, and your payment reference (UPI transaction ID or Razorpay payment ID).</li>
    <li><strong>Messages:</strong> what you send us through the contact form, email, WhatsApp or Instagram.</li>
    <li><strong>On your device:</strong> your cart and wishlist are kept in your browser's local storage so they survive a page refresh. We do not use advertising or tracking cookies.</li>
  </ul>
  <p>We do <strong>not</strong> collect or store card numbers, UPI PINs or bank passwords. Online payments are handled entirely by Razorpay, a payment gateway regulated by the Reserve Bank of India, under <a href="https://razorpay.com/privacy/" target="_blank" rel="noopener">Razorpay's privacy policy</a>.</p>

  <h2>Why we use it</h2>
  <ul>
    <li>To process, pack, ship and support your order, and to send order and delivery updates by email, SMS or WhatsApp.</li>
    <li>To handle returns, exchanges, refunds and complaints.</li>
    <li>To keep the records that tax and accounting law requires (for example GST invoices).</li>
  </ul>
  <p>We do not sell or rent your information, and we do not send marketing messages unless you ask to hear from us.</p>

  <h2>Who we share it with</h2>
  <ul>
    <li>Razorpay, to process online payments.</li>
    <li>Courier and logistics partners, to deliver your order (name, phone and address only).</li>
    <li>Our email and hosting providers, which deliver order emails and run this website.</li>
    <li>Government authorities, only where the law requires it.</li>
  </ul>

  <h2>How long we keep it</h2>
  <p>We keep order records for as long as tax law requires (GST records are kept for six years after the year's annual return is due) and delete or anonymise other personal information when it is no longer needed.</p>

  <h2>Your rights</h2>
  <p>You can ask us to show, correct or delete the personal information we hold about you, or withdraw any consent you gave, by writing to our Grievance Officer. Records we must keep by law are retained for the required period.</p>

  <h2>Security</h2>
  <p>This website uses HTTPS. Order data is accessible only to the AARK team that fulfils orders.</p>

  <h2>Contact</h2>${grievanceBlock}`,

  'refund-policy.html': `
  <p>We want you to love what you buy. This policy covers cancellations, size exchanges, returns of damaged or wrong items, and refunds. It does not limit your rights under the Consumer Protection Act, 2019 or the Consumer Protection (E-Commerce) Rules, 2020.</p>

  <h2>Damaged, defective or wrong items</h2>
  <p>If your order arrives damaged or defective, is not what you ordered, or is significantly different from its description, we will <strong>replace it or refund you in full, including shipping</strong>. We arrange and pay for the pickup or return shipping.</p>
  <ul>
    <li>Please tell us within <strong>48 hours of delivery</strong> on <a href="${wa}">WhatsApp</a> or by email, with photos of the item and the packaging. An unboxing video helps us resolve it faster.</li>
    <li>Reporting quickly lets us act fast. If you notice a defect later, contact us anyway: we will still honour genuine claims for defective items as the law requires.</li>
  </ul>

  <h2>Size exchange</h2>
  <ul>
    <li>Size exchange is accepted within <strong>7 days of delivery</strong>, subject to stock.</li>
    <li>The item must be unworn, unwashed and with original tags.</li>
    <li>For size exchanges, you pay the shipping to send the item back to us. We ship the new size free.</li>
    <li>If the size you want is out of stock, you can choose another design of the same value or get a refund of the item price.</li>
    <li>Custom-stitched items are made to your measurements and cannot be exchanged for size.</li>
  </ul>

  <h2>Cancellation</h2>
  <ul>
    <li>You can cancel any order <strong>before it is dispatched</strong> for a full refund. Message us on <a href="${wa}">WhatsApp</a> or email with your order ID. There is no cancellation fee.</li>
    <li>Once an order is dispatched it can no longer be cancelled, but the exchange and defect terms above still apply.</li>
    <li>If we cannot deliver within the time we promised, you may cancel and receive a full refund.</li>
    <li>Custom-stitched orders can be cancelled for a full refund only before stitching starts.</li>
  </ul>

  <h2>Refunds</h2>
  <ul>
    <li>Approved refunds are started within <strong>2 business days</strong> of approval (or of us receiving the returned item, where a return is needed).</li>
    <li>Refunds go back to the original payment method. Card, UPI, net banking and wallet refunds through Razorpay usually reach you in <strong>5–7 business days</strong>, depending on your bank. Payments made by direct UPI transfer are refunded to the same UPI ID.</li>
    <li>We will share the refund reference with you so you can track it with your bank.</li>
  </ul>

  <h2>Contact and grievances</h2>${grievanceBlock}`,

  'shipping-policy.html': `
  <h2>Where we deliver</h2>
  <p>We ship <strong>within India only</strong>, to all serviceable pin codes. If your pin code cannot be served by our courier partners, we will contact you and give you a full refund.</p>

  <h2>Delivery time</h2>
  <ul>
    <li><strong>Dispatch:</strong> within 3–5 business days after your payment is confirmed. Custom-stitched orders need an extra 3–5 business days.</li>
    <li><strong>Delivery:</strong> usually 5–7 business days after dispatch, depending on your location.</li>
    <li><strong>Total, door to door:</strong> about <strong>8–12 business days</strong> from payment to delivery for most pin codes. Remote locations and custom-stitched orders can take longer; we tell you if yours will.</li>
    <li>We ship from Hyderabad, Telangana.</li>
  </ul>

  <h2>Shipping charges</h2>
  <ul>
    <li>₹70 per order, <strong>free on orders of ₹2,999 or more</strong>. The charge is shown before you pay.</li>
    <li>There are no hidden charges: prices include GST.</li>
  </ul>

  <h2>Tracking</h2>
  <p>Once your order is dispatched we send the courier name and tracking number by WhatsApp or email. You can also message us for an update anytime.</p>

  <h2>Delays and failed deliveries</h2>
  <ul>
    <li>If your order is late beyond the time above, contact us. If we cannot deliver within the promised time, you can cancel for a full refund.</li>
    <li>Please give a complete address and a reachable phone number. If a parcel comes back to us because of a wrong address or repeated failed delivery attempts, we will contact you to reship. Reshipping may cost the shipping charge again.</li>
    <li>If a parcel arrives opened or damaged, please refuse it or record an unboxing video and tell us within 48 hours (see <a href="refund-policy.html">Returns &amp; Refunds</a>).</li>
  </ul>

  <h2>Contact</h2>${grievanceBlock}`,

  'contact.html': `
  <h2>Customer care</h2>
  <div class="pol-card">
    <p><strong>WhatsApp / Phone:</strong> <a href="${wa}">${esc(CC.phone)}</a></p>
    <p><strong>Email:</strong> <a href="mailto:${esc(CC.email)}">${esc(CC.email)}</a></p>
    <p><strong>Instagram:</strong> <a href="https://instagram.com/aark.fusion" target="_blank" rel="noopener">@aark.fusion</a></p>
  </div>

  <h2>Business details</h2>${sellerBlock}

  <h2>Grievance redressal</h2>
  <p>If you have a complaint about an order, a product, a payment or how we handled your information, please contact our Grievance Officer:</p>${grievanceBlock}
  <p>If you are not satisfied with our response, you can contact the National Consumer Helpline on <strong>1915</strong> or at <a href="https://consumerhelpline.gov.in" target="_blank" rel="noopener">consumerhelpline.gov.in</a>.</p>`,
};

function page({ file, title }) {
  const nav = PAGES.map((p) => `<a href="${p.file}"${p.file === file ? ' class="active" aria-current="page"' : ''}>${p.nav}</a>`).join('');
  return `<!DOCTYPE html>
<!-- GENERATED by scripts/build-policies.mjs from backend/business.json. Do not edit by hand: run npm run policies. -->
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>${title.replace(/&amp;/g, '&')} | AARK</title>
<meta name="description" content="${title.replace(/&amp;/g, '&')} for AARK (aarkfusion.com), handloom and handcrafted ethnic wear from Hyderabad.">
<link rel="canonical" href="${esc(B.website)}/${file}">
<link rel="icon" type="image/png" sizes="32x32" href="assets/img/icons/favicon-32.png">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=EB+Garamond:wght@400;500&family=Jost:wght@300;400;500;600&display=swap" rel="stylesheet">
<link rel="stylesheet" href="assets/css/policies.css">
</head>
<body>
<header class="pol-header">
  <a class="pol-logo" href="index.html">AARK</a>
  <a class="pol-back" href="index.html">← Back to shop</a>
</header>
<nav class="pol-nav" aria-label="Policies">${nav}</nav>
<main class="pol-main">
  <h1>${title}</h1>
  <p class="pol-updated">Last updated: ${esc(B.policies_updated)}</p>
${BODY[file].trim()}
</main>
<footer class="pol-footer">
  <p>${seller} · GSTIN ${esc(B.gstin)}</p>
  <p>${esc(B.address)}</p>
  <p>${PAGES.map((p) => `<a href="${p.file}">${p.nav}</a>`).join(' · ')}</p>
</footer>
</body>
</html>
`;
}

const check = process.argv.includes('--check');
let stale = [];
for (const p of PAGES) {
  const html = page(p);
  if (check) {
    let cur = '';
    try { cur = readFileSync(p.file, 'utf8'); } catch {}
    if (cur !== html) stale.push(p.file);
  } else {
    writeFileSync(p.file, html);
    console.log(`wrote ${p.file}`);
  }
}
if (check) {
  if (stale.length) { console.error(`Policy pages out of date: ${stale.join(', ')}. Run: npm run policies`); process.exit(1); }
  console.log('Policy pages are up to date.');
}

export const POLICY_FILES = PAGES.map((p) => p.file);
