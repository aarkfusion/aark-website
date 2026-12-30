# CLAUDE.md

Guidance for Claude Code (and humans) working in this repository — the AARK storefront at **aarkfusion.com**.

## Layout

```
index.html  checkout.html  admin.html     ← the three app pages (published)
terms.html privacy.html refund-policy.html shipping-policy.html contact.html ← GENERATED policy pages (npm run policies)
CNAME  inventory.json  prices.json  coupons.json  ← published data (stock; price per SKU/size; offer codes)
assets/
  css/site.css                            ← storefront styles
  js/config.js                            ← constants, SERIES_META, COLLECTION_META
  js/catalog.generated.js                 ← GENERATED — never hand-edit (npm run sync)
  js/app.js                               ← products, shop, cart, pages, homepage
  js/context-menu.js                      ← right-click menu + image protection
  js/banner.js                            ← sitewide offer bar (reads coupons.json)
  js/pricing.js                           ← shipping rules + GST (mirrors backend/gst.py)
  img/products/<SKU>_<n>.jpg              ← product photos (1 = front, then alternates, back last)
  img/site/  img/icons/                  ← hero, size guides, icons + share card
backend/                                  ← Flask order/contact/admin API (Vultr, Mumbai — see deploy/)
deploy/                                   ← self-hosting kit (Vultr): provision.sh, deploy.sh, systemd, nginx, runbook
data/                                     ← sheet exports + catalog config + sales log (inputs to the sync)
scripts/sync-catalog.mjs                  ← builds catalog.generated.js, inventory.json, prices.json
tests/unit  tests/e2e  tests/backend      ← see Commands
docs/  integrations/                      ← setup notes, architecture graph, Google Apps Script
.githooks/pre-push  .github/workflows/    ← versioned hook; CI (tests) + gated Pages deploy
```

There is no build step: the pages load `assets/` directly. `aark-website.html` (old preview copy) was retired — preview with `npm run serve` (http://localhost:8080).

## Commands

```bash
npm install                 # also enables the versioned pre-push hook (core.hooksPath .githooks)
npm run serve               # local preview on :8080
npm test                    # unit + backend tests (offline) — CI runs this on every push/PR
npm run test:e2e            # Playwright flows (needs `npm run serve` in another terminal)
npm run test:live           # includes the live backend health check
npm run sync                # rebuild catalog from data/ (see "Catalog sync")
npm run policies            # regenerate the policy pages from backend/business.json
```

**Pre-push hook** (`.githooks/pre-push`): blocks the push if `inventory.json` / `data/sales-log.json` changed on GitHub since your last pull (orders and admin edits commit there — pull first), then runs `npm test`.

**Commits/pushes need the owner's explicit approval.** Pushing to `main` deploys the live site (GitHub Pages).
**The backend no longer deploys itself.** It runs on Vultr; a change under `backend/` reaches
production only when someone runs `deploy/deploy.sh` on the server. Pushing is not shipping.

## Catalog sync (source of truth = the Google Sheets)

`scripts/sync-catalog.mjs` reads:
- `data/inventory-{women,men,girls,boy}.csv` — tabs of the "website inventory" Google Sheet (stock per size; adult price in a `Price` column, kids prices in `Price (1-6 y)` / `Price (7-14 y)` columns)
- `data/price-list.csv` — the "Price list" Google Sheet (SKU ranges → product name and fabric; its prices are not used)
- `data/catalog-config.json` — renamed-SKU aliases, inquiry-only SKUs (photo but no stock), `seriesOverrides`, price rounding (`nearest-70`: ₹1,100 → ₹1,070)
- `data/catalog-added.json` — first-seen date per SKU (drives the New badge and Newest First); new SKUs get today's date
- `data/sales-log.json` — every order (appended by the backend); `data/last-sync.json` — when the catalog was last synced
- `assets/img/products/` — photos

and writes `assets/js/catalog.generated.js` (`CATALOG_FILES`, `PRODUCT_IMAGES`, `CATALOG_SIZES`, `CATALOG_PRICE_BY_SIZE`, `CATALOG_FABRIC`, `CATALOG_TITLES`, `CATALOG_ADDED_ON`, `SKU_ALIASES`), `inventory.json` and `prices.json`.

**Prices come from the inventory sheet only** — adults from its `Price` column, kids from `Price (1-6 y)` / `Price (7-14 y)`. `data/price-list.csv` supplies product names and fabric, never a price, so the two sheets can't disagree on what a piece costs. A SKU on the sheet with no price shows "Price on request" (and the sync warns); an inquiry-only SKU (photo but no sheet row) carries no price at all — it is published as `SKU_na` and shows "Request for Inquiry".

**Series names** come from the sheet's `Series` column → `CATALOG_SERIES` → `buildProduct`, with `SERIES_META[prefix].series` as the fallback for pieces with no sheet row. The homepage carousel and marquee (`homeCollectionLabels`), the collection cards and `admin.html` all derive their labels from this, so renaming a series in the sheet renames it everywhere; `HOME_COLLECTIONS[].name` is only a fallback. Two entries that resolve to the same series get the category appended ("The Ananta Series · Long Frocks").

The sheet's `Series (English)` column → `CATALOG_SERIES_EN` is shown **only on the shop-view category chips**, as "Riju Series (Straight cut kurti)"; chips that would read the same get the garment type appended. It is deliberately absent from the homepage, collection tiles and product pages. `data/catalog-config.json` → `seriesOverrides` (keyed by SKU or 2-letter prefix) can override both names when the sheet hasn't caught up — the sync reports every override it applies, so remove the entry once the sheet is fixed. None is set at present.

**Website sales vs. the sheet:** for every sale logged since the last sync (`data/last-sync.json`), the sync compares that SKU/size in the new sheet with the previous export (git HEAD). Unchanged cell → the sheet wasn't updated for the sale → it's subtracted (and reported). Edited cell → the sheet wins. Every SKU on the sheet is sellable (0 stock = sold out); SKUs with a photo but not on the sheet become "Request for Inquiry" automatically. XXXL appears on a product only when it has stock.

To refresh from the Google Sheet: export the workbook (Drive → xlsx), write each tab to `data/inventory-<tab>.csv`, run `npm run sync`, review the notes it prints, commit.

## Storefront architecture

- **Routing:** single-page app. `showPage(pageId)` swaps `.page` divs; hashes `#product-<SKU>`, `#shop-<filter>`; `popstate` restores product, group, category and occasion views.
- **Products:** `CATALOG_FILES` (`SKU_price.ext`) → `buildProduct()` with `SERIES_META` (2-letter prefix: SC ST F0 SF LF AK AL CS LS SS SH LT JS WM MK KF KS KC KJ BK), `COLLECTION_META` (group women/kids/men), `PRODUCT_IMAGES`, `VARIANT_GROUPS` (grouped cards; `repSku` shown, others `isGroupHidden`).
- **Names:** `PRODUCT_STYLE_NAMES` (curated) > `CATALOG_TITLES` (price list) > series name.
- **Prices:** `formatINR()` everywhere (₹1,470). Kids items carry `priceBySize`; detail price, cart and buy-now use `getPriceForSize()`.
- **Stock:** `inventory.json` fetched at load. `getAvailableStock()` = stock − cart − `aark_confirmed_deductions` (localStorage). SKUs absent from `inventory.json` are sold out → "Request for Inquiry" (cards and detail).
- **Shop views:** `showShopGroup('women'|'kids'|'men')`, `showShopWithFilter(category)`, `showShopOccasion(key)` (`OCCASIONS`). Filter chips are garment types scoped to the current group; on phones they open as a bottom sheet.
- **Homepage:** carousel + marquee from `HOME_COLLECTIONS`; New Arrivals row = newest in-stock pieces.
- **Pricing (`assets/js/pricing.js`):** shipping (`SHIPPING_FLAT` ₹70, free from `SHIPPING_FREE_AT` ₹2,999) and GST. **Site prices are GST-inclusive.** GST per piece: taxable value ≤ ₹2,500 → 5%, above → 18%; worked back from the inclusive price, so price ≤ ₹2,625 → 5%, else 18%. Shipping is taxed at the order's highest goods rate. Cart, checkout and product pages show "Inclusive of all taxes" / "Inclusive of GST ₹X". `backend/gst.py` applies the same rules to the emails (CGST+SGST when the customer's state = seller state, else IGST); `tests/unit/test-pricing.mjs` checks the two agree.
- **Policy pages:** generated by `scripts/build-policies.mjs` from `backend/business.json` (seller legal name, GSTIN, address, customer care, grievance officer). Never hand-edit the HTML; `npm test` fails if they are stale. Footer and checkout link them; product pages show country of origin. Required by the Consumer Protection (E-Commerce) Rules 2020 and Razorpay's website review.
- **Offer codes:** back for the New Year 2027 promotion (the Dec 2026 sale module is still in git history at `assets/js/sale/`, `assets/css/sale.css` and was not reused). Codes and their rules live in **`coupons.json`**, published next to `prices.json`; `assets/js/pricing.js` reads it in the browser and `backend/coupons.py` applies the identical rules on the server, with `tests/unit/test-coupons.mjs` checking the two agree on 300 carts. Because the backend fetches `coupons.json` over HTTP per order, **changing a code, a limit or an end date is a push to `main` only — no backend deploy**.
  - `/create-order` re-checks every code and re-prices the cart. A code the server won't honour **fails the order** (409) rather than being dropped silently, so a customer can never be charged more than the page showed.
  - The checkout only shows the code box when `/payment-config` returns `"coupons": true`. A storefront newer than its backend therefore hides the box instead of promising a discount the server would ignore.
  - The free-shipping threshold is judged on the subtotal **before** the discount, so applying a code never makes the ₹70 reappear.
  - A discount shown on an invoice reduces the taxable value (CGST Act s.15(3)(a)), so `coupons.apportion()` spreads an order-level discount across the lines and the per-piece GST slab is then judged on the **discounted** price. Order emails tax the discounted value.
  - `maxDiscount` caps what a percentage code gives back (both 10% codes are capped at ₹750). Without it a percentage is open-ended: 10% of a ₹14,700 order is ₹1,470, against ₹500 for the largest flat code. The cap is stated in the code's `label`, so the checkout shows it when the code is applied.
  - **The banner** (`assets/js/banner.js`, included on `index.html` and `checkout.html`) advertises whichever code `coupons.json` → `featured` names, using that code's own `label` and `until`. It hides itself once the last day passes in IST, so a finished promotion needs no cleanup; set `featured` to `""` to take it down early. It is ivory rather than teal so it reads as an offer and not as part of the header, and it shifts the fixed header down rather than covering it. `tests/e2e/test-banner.mjs` pins all of that.
  - Two codes are deliberately identical (`NEWYEAR10`, `NEWYEAR2027`) so redemptions can be attributed: `NEWYEAR10` is on the printed cards, `NEWYEAR2027` is what the website banner shows.

## Backend (`backend/app.py`, Vultr — `https://api.aarkfusion.com`)

- `POST /place-order` — emails owner + customer; **re-prices the order against `prices.json`** (plus admin price overrides in `inventory.json`) and flags mismatches in the owner email (never blocks, never tells the browser); deducts stock in `inventory.json` and appends to `data/sales-log.json` via the GitHub API.
- **Online payments (Razorpay, `backend/razorpay_gateway.py`):** `GET /payment-config` (public key + mode) → `POST /create-order` (server prices the cart from `prices.json` + admin overrides + shipping, checks stock, creates the Razorpay order; customer + cart are stored in the order's `notes`, so no database) → Razorpay pop-up on `checkout.html` → `POST /verify-payment` (HMAC signature, then amount/status re-checked with Razorpay; captures if only authorized) → fulfilment in a background thread: owner + customer emails, stock deduction, sales log. `POST /razorpay-webhook` (`order.paid`, `payment.captured`, `payment.failed`) is the backup path. Fulfilment runs once per order: in-process set + the sales-log append on GitHub (SHA check) is the claim. Test keys (`rzp_test_`): checkout shows the button only with `?paytest=1`; emails say `[TEST]`; stock and sales log untouched. Without keys the checkout falls back to manual UPI (QR + UTR).
- **GST in emails:** both order paths add a GST summary (`gst.summary_html`). Seller details (legal name, GSTIN, state, address) live in `backend/business.json`; the GSTIN's first two digits set the seller state.
- `POST /contact`, `POST /admin/login`, `GET/POST /admin/inventory` (admin page).
- Env: `GMAIL_*`, `OWNER_EMAIL`, `ADMIN_PASSWORD`, `GITHUB_TOKEN`, `GITHUB_REPO`, `GITHUB_BRANCH`, `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET`, optional `PRICES_URL`, `SHIPPING_FLAT`, `SHIPPING_FREE_AT`. Razorpay secrets live only in `/etc/aark-backend.env` on the server (`root:aark 0640`), never in this public repo.

## Self-hosting (`deploy/`)

Razorpay's live-key allowlist takes individual IPs only, and Render egresses
from two shared /24s, so the backend is moving to a single Vultr instance in
Mumbai with one static IPv4. `deploy/README.md` is the runbook.

**Outbound SMTP decides the host.** DigitalOcean blocks 25, 465 **and** 587 on
every droplet, which would silence every order email; Vultr and AWS block only
25, so `smtp.gmail.com:465` keeps working. `send_email` now reads
`SMTP_HOST/PORT/USER/PASSWORD` and `MAIL_FROM`, defaulting to the original
Gmail behaviour, so the backend is portable between hosts. `provision.sh`
preflights the relay and warns loudly if it is unreachable.

AWS Lightsail was the first choice but the new AWS account would not activate
(services still blocked a week after upgrading to the paid plan), so Vultr it
is. Nothing in the kit is provider-specific: it is Ubuntu, nginx, systemd and
certbot, and runs anywhere.

The systemd unit runs **one** gunicorn worker with threads, deliberately:
Razorpay fulfilment de-duplicates through an in-process set (`_fulfilled` in
`app.py`), so `/verify-payment` and `/razorpay-webhook` must be served by the
same process or an order can be fulfilled twice. Add threads, not workers.

## Deploy

- GitHub Pages source is **GitHub Actions**. Every push to `main` runs `deploy-pages.yml`: tests first (reuses `ci.yml`), then it publishes only the public files (pages, `assets/`, `inventory.json`, `prices.json`, `coupons.json`, `CNAME`). A failing test means no deploy.
- Commits made by the order backend / admin page (stock updates) also trigger a deploy, so the live `inventory.json` stays current.
