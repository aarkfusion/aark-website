/* AARK storefront — products, shop, cart, pages */


// "New" = first appeared on the site within the last 60 days (CATALOG_ADDED_ON is generated)
const NEW_ARRIVAL_DAYS = 60;
const NEW_SKUS = new Set(Object.keys(CATALOG_ADDED_ON).filter(sku =>
  (Date.now() - Date.parse(CATALOG_ADDED_ON[sku])) < NEW_ARRIVAL_DAYS * 864e5));
const FEATURED_SKUS = new Set(['SC001', 'SC006', 'ST003', 'F002', 'KST011']);

function buildWhatsAppHref(message) {
  return `${WHATSAPP_URL}?text=${encodeURIComponent(message)}`;
}

function getHeartIconMarkup() {
  return `<span class="heart-icon" aria-hidden="true"><svg viewBox="0 0 24 24" focusable="false" aria-hidden="true"><path d="M12 21.35 10.55 20.03C5.4 15.36 2 12.28 2 8.5A5.5 5.5 0 0 1 7.5 3C9.24 3 10.91 3.81 12 5.09 13.09 3.81 14.76 3 16.5 3A5.5 5.5 0 0 1 22 8.5c0 3.78-3.4 6.86-8.55 11.54Z"/></svg></span>`;
}

function escapeHtml(value) {
  return String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

// Canonical customer-facing copy. Defined once: these blocks appear on both the
// standard and the grouped-variant product pages, and used to be duplicated,
// which is how the delivery and returns wording drifted out of step with the
// policy pages. Change it here and both pages follow.
const DELIVERY_BLURB = 'Delivery takes 8\u201312 business days door to door anywhere in India: dispatched within 3\u20135 business days of payment, then usually 5\u20137 business days in transit. Shipping is \u20b970, free on orders of \u20b92,999 and above.';
const RETURNS_BLURB  = 'Size exchange accepted within 7 days \u2014 item must be unworn with original tags, and return shipping for a size change is yours. If an item arrives defective we replace it; if a replacement isn\u2019t possible we refund you in full, and we arrange and pay for the return pickup. Custom-stitched items are non-returnable unless defective.';

function buildProductDescription(meta, sku) {
  const descMap = {
    SC: [
      'A beautifully crafted straight-cut kurti in a vibrant ethnic print. Designed for all-day comfort with a clean, polished silhouette that pairs effortlessly with churidars or palazzos.',
      'An elegant everyday kurti featuring a rich ethnic motif. Tailored in a relaxed straight-cut fit, perfect for casual outings and festive occasions alike.',
      'A refined straight-cut kurti with intricate print detailing. Made from breathable fabric that keeps you comfortable and stylish through the day.',
    ],
    ST: [
      'A chic fusion top with a striking ethnic print. The relaxed fit and versatile length make it easy to style with leggings, palazzos, or jeans.',
      'A modern fusion top featuring a bold kalamkari-inspired motif. Light, breathable, and designed for the woman who moves with ease and confidence.',
      'An artfully printed fusion top that blends traditional patterns with contemporary silhouette. Pairs well with both ethnic and casual bottoms.',
    ],
    F0: [
      'A flowing midi frock with a stunning hand-block print. Cut for graceful movement, this piece works beautifully for both everyday wear and festive gatherings.',
      'An elegant frock adorned with a traditional ethnic motif. The relaxed A-line cut and premium fabric make it a go-to for celebrations and casual days alike.',
      'A beautifully printed frock with a fluid drape and rich ethnic character. Designed to be worn from morning to evening without compromising comfort or style.',
    ],
    KS: [
      'A playful skirt-and-top set in a vibrant ethnic print. Made with kid-safe dyes and breathable cotton — gentle on little ones and easy for all-day play.',
      'A cheerful two-piece set with a fun ethnic motif. Crafted with kid-safe dyes and soft, skin-friendly cotton for festive days and everyday adventures alike.',
    ],
    AK: [
      'A graceful floor-length Anarkali with a flowing, tiered silhouette. Designed to move beautifully and layer over churidars or leggings.',
    ],
    AL: [
      'A flattering A-line dress that skims the frame for an easy, elegant drape. Versatile enough for daytime and festive wear alike.',
    ],
    JS: [
      'A relaxed one-piece jumpsuit that pairs comfort with a put-together look. Effortless from day to evening.',
    ],
    LT: [
      'An elegant longline top with clean lines and a relaxed drape. Pairs easily with leggings, palazzos, or jeans.',
    ],
    SF: [
      'A charming short frock with an airy, easy fit. Light and breezy for casual days.',
    ],
    SH: [
      'A versatile open-front shrug that layers effortlessly over any outfit for a finished, relaxed look.',
    ],
    LF: [
      'A floor-length frock with a flowing silhouette and rich traditional textile — made to stand out at weddings, poojas and festive gatherings.',
    ],
    CS: [
      'A coordinated set in handcrafted fabric — wear it together for a put-together look, or mix the pieces with your favourites.',
      'A matching co-ord set that blends traditional prints with a modern cut. Comfortable, easy to style and ready for any occasion.',
    ],
    LS: [
      'A graceful skirt with a comfortable waist and an easy, flowing fall. Pairs beautifully with short tops and blouses.',
    ],
    SS: [
      'A playful skirt in a traditional print with an easy, comfortable fit. Style it with crop tops or short kurtis.',
    ],
    WM: [
      'A short kurti layered with a matching overcoat — a fresh, contemporary take on traditional prints.',
    ],
    MK: [
      'A classic men\'s kurta in handcrafted fabric with a clean straight cut. Comfortable for long festive days and family functions.',
      'A handsome kurta with a traditional print and a relaxed fit. Pairs well with churidars, pyjamas or jeans.',
    ],
    KF: [
      'A sweet, twirl-ready frock for little ones in soft, breathable fabric. Made with kid-safe dyes for all-day comfort.',
    ],
    KC: [
      'A cheerful co-ord set for kids in soft, breathable fabric — easy to wear and made for play.',
    ],
    KJ: [
      'A comfy one-piece jumpsuit for kids in soft, breathable fabric — easy to wear and made for play.',
    ],
    BK: [
      'A smart little kurta for boys in soft, breathable fabric — perfect for festivals and family occasions, and to match with the family.',
    ],
  };
  const prefix = sku.slice(0, 2);
  const seq = Number((sku.match(/\d+$/) || ['0'])[0]);
  const pool = descMap[prefix] || descMap.SC;
  // Fabric and fit live in the "Fabric & Care" / "Fit & Style Notes" accordions — not repeated here
  return pool[(seq - 1) % pool.length];
}


const VARIANT_GROUPS = {
  'riju-kurti': {
    repSku: 'SC001',
    patterns: [
      { sku: 'SC001', name: 'Nritya',     imgs: ['assets/img/products/SC001_1.jpg','assets/img/products/SC001_2.jpg','assets/img/products/SC001_3.jpg'] },
      { sku: 'SC002', name: 'Warli Sage', imgs: ['assets/img/products/SC002_1.jpg','assets/img/products/SC002_2.jpg','assets/img/products/SC002_3.jpg'] },
      { sku: 'SC003', name: 'Padma',      imgs: ['assets/img/products/SC003_1.jpg','assets/img/products/SC003_2.jpg','assets/img/products/SC003_3.jpg'] },
      { sku: 'SC010', name: 'Gaja Utsav', imgs: ['assets/img/products/SC010_1.jpg','assets/img/products/SC010_2.jpg'] },
      { sku: 'SC011', name: 'Amber Gaja', imgs: ['assets/img/products/SC011_1.jpg','assets/img/products/SC011_2.jpg','assets/img/products/SC011_3.jpg'] },
      { sku: 'SC012', name: 'Katha',      imgs: ['assets/img/products/SC012_1.jpg','assets/img/products/SC012_2.jpg'] },
    ]
  },
  'riju-kurti-2': {
    repSku: 'SC004',
    patterns: [
      { sku: 'SC004', name: 'Sabha',      imgs: ['assets/img/products/SC004_870.jpg'] },
      { sku: 'SC005', name: 'Kaash',      imgs: ['assets/img/products/SC005_870.jpg'] },
      { sku: 'SC006', name: 'Parna',      imgs: ['assets/img/products/SC006_870.jpg'] },
      { sku: 'SC008', name: 'Kesari Bel', imgs: ['assets/img/products/SC008_870.jpg'] },
      { sku: 'SC009', name: 'Lal Keri',   imgs: ['assets/img/products/SC009_870.jpg'] },
    ]
  },
  'alpa-peplum': {
    repSku: 'ST001',
    patterns: [
      { sku: 'ST001', name: 'Haldi Pushpa', imgs: ['assets/img/products/ST001_1.jpg','assets/img/products/ST001_2.jpg','assets/img/products/ST001_3.jpg'] },
      { sku: 'ST002', name: 'Neela Pushpa', imgs: ['assets/img/products/ST002_1.jpg','assets/img/products/ST002_2.jpg','assets/img/products/ST002_3.jpg','assets/img/products/ST002_4.jpg'] },
      { sku: 'ST003', name: 'Lok Katha',    imgs: ['assets/img/products/ST003_1.jpg','assets/img/products/ST003_2.jpg','assets/img/products/ST003_3.jpg','assets/img/products/ST003_4.jpg'] },
      { sku: 'ST007', name: 'Keri Raga',    imgs: ['assets/img/products/ST007_1.jpg','assets/img/products/ST007_2.jpg','assets/img/products/ST007_3.jpg','assets/img/products/ST007_4.jpg'] },
    ]
  },
  'alpa-crop-3q': {
    repSku: 'ST010',
    patterns: [
      { sku: 'ST010', name: 'Mriga',      imgs: ['assets/img/products/ST010_1.jpg','assets/img/products/ST010_2.jpg','assets/img/products/ST010_3.jpg'] },
      { sku: 'ST011', name: 'Nila Pushpa', imgs: ['assets/img/products/ST011_1.jpg','assets/img/products/ST011_2.jpg','assets/img/products/ST011_3.jpg'] },
      { sku: 'ST012', name: 'Devi Katha', imgs: ['assets/img/products/ST012_1.jpg','assets/img/products/ST012_2.jpg','assets/img/products/ST012_3.jpg'] },
    ]
  },
  'alpa-crop-sl': {
    repSku: 'ST013',
    patterns: [
      { sku: 'ST013', name: 'Lal Devi',      imgs: ['assets/img/products/ST013_1.jpg','assets/img/products/ST013_2.jpg','assets/img/products/ST013_3.jpg','assets/img/products/ST013_4.jpg'] },
      { sku: 'ST014', name: 'Crimson Bodhi', imgs: ['assets/img/products/ST014_1.jpg','assets/img/products/ST014_2.jpg','assets/img/products/ST014_3.jpg'] },
      { sku: 'ST015', name: 'Nila Malika',   imgs: ['assets/img/products/ST015_1.jpg','assets/img/products/ST015_2.jpg','assets/img/products/ST015_3.jpg','assets/img/products/ST015_4.jpg'] },
    ]
  },
};
// Which shop group (women / kids / men) each series belongs to, plus optional collection-card image.
const COLLECTION_META = {
  SC: { group: 'women', image: 'assets/img/products/SC001_1.jpg' },
  ST: { group: 'women', image: 'assets/img/products/ST011_1.jpg' },
  F0: { group: 'women', image: 'assets/img/products/F0005_1.jpg' },
  KS: { group: 'kids' },
  AK: { group: 'women' },
  AL: { group: 'women' },
  JS: { group: 'women' },
  LT: { group: 'women' },
  SF: { group: 'women' },
  SH: { group: 'women' },
  LF: { group: 'women' },
  CS: { group: 'women' },
  LS: { group: 'women' },
  SS: { group: 'women' },
  WM: { group: 'women' },
  MK: { group: 'men' },
  KF: { group: 'kids' },
  KT: { group: 'kids' },
  KC: { group: 'kids' },
  KJ: { group: 'kids' },
  BK: { group: 'kids' },
};

const SKU_TO_VARIANT_GROUP = {};
for (const [key, grp] of Object.entries(VARIANT_GROUPS)) {
  grp.patterns.forEach(pt => { SKU_TO_VARIANT_GROUP[pt.sku] = key; });
}

const PRODUCT_STYLE_NAMES = {
  SC007: 'Gram Katha',
  SC013: 'Aangan',
  F002: 'Suvarna Bel',
  F003: 'Pakshi Bel',
  F004: 'Hara Bodhi',
  F005: 'Lal Bodhi',
  F006: 'Aranya Utsav',
  F009: 'Ranga Mukha',
  F012: 'Nilambari',
  F013: 'Surya Pushpa',
};

function buildProduct(file, index) {
  const [sku, priceWithExt] = file.split('_');
  const prefix = sku.slice(0, 2);
  const sequence = Number((sku.match(/\d+$/) || ['0'])[0]);
  const price = Number(priceWithExt.split('.')[0]);
  const meta = SERIES_META[prefix];
  const photos = PRODUCT_IMAGES[sku] || null;
  const group = (COLLECTION_META[prefix] || {}).group || 'women';
  const fabric = CATALOG_FABRIC[sku] || meta.fabric;
  const sizes = CATALOG_SIZES[sku] || meta.sizes;
  // Series name: the inventory sheet's Series column wins; SERIES_META covers
  // pieces with no sheet row (inquiry-only items).
  const series = CATALOG_SERIES[sku] || meta.series;
  const seriesEn = CATALOG_SERIES_EN[sku] || null;   // plain-English name, for the shop chips
  // Customer-facing name: curated pattern name > price-list name > series name
  const title = PRODUCT_STYLE_NAMES[sku] || CATALOG_TITLES[sku] || `${series.replace(/^The /, '')} ${meta.productLabel}`;

  return {
    id: index + 1,
    sku,
    prefix,
    sequence,
    cat: meta.cat,
    categoryLabel: meta.categoryLabel,
    series,
    seriesEn,
    name: title,
    title,
    price,
    image: photos ? photos[0] : `assets/img/products/${file}`,
    hoverImage: photos ? (photos[1] || photos[0]) : `assets/img/products/${file}`,
    images: photos || [`assets/img/products/${file}`],
    desc: buildProductDescription({ ...meta, fabric }, sku),
    fabric,
    sizes,
    priceBySize: CATALOG_PRICE_BY_SIZE[sku] || null,
    group,
    tags: [series, meta.categoryLabel, sku, ...(Number.isNaN(price) ? [] : [formatINR(price)]), ...(group === 'kids' ? ['Kids Safe'] : [])],
    kidSafe: group === 'kids',
    badge: NEW_SKUS.has(sku) ? 'new' : '',
    featured: FEATURED_SKUS.has(sku),
    fitNote: meta.fitNote,
    allowCart: true,
    sortIndex: index + 1,
    variantGroupKey: SKU_TO_VARIANT_GROUP[sku] || null,
    isGroupRep: SKU_TO_VARIANT_GROUP[sku] ? VARIANT_GROUPS[SKU_TO_VARIANT_GROUP[sku]].repSku === sku : false,
    isGroupHidden: SKU_TO_VARIANT_GROUP[sku] ? VARIANT_GROUPS[SKU_TO_VARIANT_GROUP[sku]].repSku !== sku : false,
  };
}

function canAddToCart(product) {
  return product.allowCart !== false && typeof product.price === 'number' && !Number.isNaN(product.price);
}

// Indian-style rupee formatting: 1470 → ₹1,470, 125000 → ₹1,25,000
function formatINR(n) { return '₹' + Number(n).toLocaleString('en-IN'); }

function getProductPriceLabel(product, size) {
  if (!canAddToCart(product)) return product.priceLabel || 'Price on request';
  if (product.priceBySize) {
    if (size && product.priceBySize[size] != null) return formatINR(product.priceBySize[size]);
    const prices = Object.values(product.priceBySize);
    const min = Math.min(...prices);
    return prices.some(p => p !== min) ? `From ${formatINR(min)}` : formatINR(min);
  }
  return formatINR(product.price);
}

// Kids items are priced by age band — the price follows the selected size.
function getPriceForSize(product, size) {
  if (product.priceBySize && size && product.priceBySize[size] != null) return product.priceBySize[size];
  return product.price;
}

function getDefaultSize(product) {
  return product.sizes.includes('M') ? 'M' : product.sizes[0];
}

function sortProductList(list, mode = currentSort) {
  const sorted = [...list];

  if (mode === 'price-asc') {
    sorted.sort((a, b) => {
      const priceA = typeof a.price === 'number' ? a.price : Number.POSITIVE_INFINITY;
      const priceB = typeof b.price === 'number' ? b.price : Number.POSITIVE_INFINITY;
      return (priceA - priceB) || a.name.localeCompare(b.name);
    });
  } else if (mode === 'price-desc') {
    sorted.sort((a, b) => {
      const priceA = typeof a.price === 'number' ? a.price : Number.NEGATIVE_INFINITY;
      const priceB = typeof b.price === 'number' ? b.price : Number.NEGATIVE_INFINITY;
      return (priceB - priceA) || a.name.localeCompare(b.name);
    });
  } else if (mode === 'series') {
    sorted.sort((a, b) => {
      return (PREFIX_ORDER[a.prefix] - PREFIX_ORDER[b.prefix]) || (a.sequence - b.sequence);
    });
  } else {
    sorted.sort((a, b) => {
      return (b.sortIndex - a.sortIndex) || (PREFIX_ORDER[a.prefix] - PREFIX_ORDER[b.prefix]);
    });
  }

  if (inventoryLoaded) {
    sorted.sort((a, b) => (isFullySoldOut(a) ? 1 : 0) - (isFullySoldOut(b) ? 1 : 0));
  }

  return sorted;
}

function getFilteredProducts() {
  // When a category filter is active, ungroup variants — show every pattern as its own card
  const ungroup = !!activeFilters.category;
  let filtered = products.filter(p => {
    // Out-of-stock products are no longer hidden — they render as "Request for Inquiry".
    if (!ungroup && p.isGroupHidden) return false;
    return true;
  });

  if (activeFilters.category) {
    filtered = filtered.filter(product => product.cat === activeFilters.category);
  }

  if (activeFilters.group) {
    filtered = filtered.filter(product => product.group === activeFilters.group);
  }

  if (activeFilters.occasion) {
    filtered = filtered.filter(product => matchesOccasion(product, activeFilters.occasion));
  }

  if (activeFilters.size) {
    const sz = activeFilters.size;
    filtered = filtered.filter(product => {
      if (!product.sizes.includes(sz)) return false; // product doesn't carry this size at all
      if (!inventoryLoaded) return true;              // inventory not ready — show all size-matches
      if (!inventory.hasOwnProperty(product.sku)) return true; // SKU not tracked → assume available
      return getAvailableStock(product.sku, sz) > 0;  // tracked SKU — only show if in stock
    });
  }

  return sortProductList(filtered);
}

const products = [...CATALOG_FILES.map(buildProduct)].map((product, index) => ({
  ...product,
  id: index + 1,
}));

let cart = [];
let wishlist = [];
let inventory = {};
let inventoryLoaded = false;
let currentProduct = null;

function getConfirmedDeductions(sku, size) {
  try {
    const raw = localStorage.getItem('aark_confirmed_deductions');
    const d = raw ? JSON.parse(raw) : {};
    return (d[sku] || {})[size] || 0;
  } catch(e) { return 0; }
}

// Returns how many units are still purchasable (base stock minus cart and confirmed orders)
function getAvailableStock(sku, size) {
  if (!inventoryLoaded) return 99;
  const base = (inventory[sku] || {})[size] || 0;
  const inCart = cart.filter(c => c.sku === sku && c.selectedSize === size)
                     .reduce((s, c) => s + c.qty, 0);
  return Math.max(0, base - inCart - getConfirmedDeductions(sku, size));
}

// true when a product has no stock — untracked SKUs (absent from inventory.json) are treated as sold out
function isFullySoldOut(p, ungroup = false) {
  if (!inventoryLoaded) return false;
  if (!ungroup && p.isGroupRep && p.variantGroupKey) {
    return !VARIANT_GROUPS[p.variantGroupKey].patterns.some(pt => {
      if (!inventory.hasOwnProperty(pt.sku)) return false; // untracked = sold out
      const prod = products.find(x => x.sku === pt.sku);
      if (!prod) return false;
      return !prod.sizes.every(s => getAvailableStock(pt.sku, s) === 0);
    });
  }
  if (!inventory.hasOwnProperty(p.sku)) return true; // untracked = hidden
  return p.sizes.every(s => getAvailableStock(p.sku, s) === 0);
}
let activeFilters = {};
let currentSort = 'newest';
let isSubmittingContactForm = false;
const SEARCH_RESULT_LIMIT = 12;

// ══════════════════════════════════════════
// PAGE NAVIGATION
// ══════════════════════════════════════════
function showPage(pageId, addToHistory = true) {
  if (document.getElementById('shopSidebar')?.classList.contains('open')) closeFilterSheet();
  document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
  const pg = document.getElementById('page-' + pageId);
  if (pg) {
    pg.classList.add('active');
    window.scrollTo(0, 0);
    document.getElementById('header').classList.remove('scrolled');
    document.body.classList.remove('nav-scrolled');
    document.body.classList.add('nav-solid'); // header is always solid teal
  }
  document.getElementById('mobileNav').classList.remove('open');
  closeSearch();
  updateMobileNav(pageId);
  if (pageId === 'home') initHomeGrids();
  if (pageId === 'shop') initShopGrid();
  if (pageId === 'new') initNewGrid();
  if (pageId === 'wishlist') initWishlistGrid();
  if (pageId === 'collections') {
    document.querySelectorAll('.coll-card[data-group]').forEach(c => c.style.display = '');
  }
  if (addToHistory) {
    const url = pageId === 'home' ? location.pathname : ('#' + pageId);
    history.pushState({ type: 'page', pageId }, '', url);
  }
}

function updateMobileNav(pageId) {
  document.querySelectorAll('.mobile-bottom-nav a').forEach(a => a.classList.remove('active'));
  const mbn = document.getElementById('mbn-' + pageId);
  if (mbn) mbn.classList.add('active');
}

const ADULT_SIZES = ['XS','S','M','L','XL','XXL','XXXL'];
const KIDS_SIZES  = ['5-6yr','7-8yr','9-10yr','11-12yr','13-14yr'];
// Catalog kids sizes (sheet age bands). KIDS_SIZES above is the legacy 5–14 yr set.
const KIDS_AGE_SIZES = ['Newborn','1-2yr','3-4yr','5-6yr','7-8yr','9-10yr','11-12yr','13-14yr'];

function isKidsCategory(category) {
  return !!category && Object.keys(SERIES_META).some(pre => SERIES_META[pre].cat === category && (COLLECTION_META[pre] || {}).group === 'kids');
}

function renderSizeFilterChips(category) {
  const container = document.getElementById('sizeFilterOptions');
  if (!container) return;
  const sizes = (isKidsCategory(category) || activeFilters.group === 'kids') ? KIDS_AGE_SIZES : ADULT_SIZES;
  container.innerHTML = sizes.map(sz =>
    `<div class="filter-chip${activeFilters.size === sz ? ' selected' : ''}" data-filter-type="size" data-filter-value="${sz}" onclick="toggleFilter(this,'size','${sz}')">${sz}</div>`
  ).join('');
}

function showShopWithFilter(filter) {
  if (filter === 'women' || filter === 'kids' || filter === 'men') { showShopGroup(filter); return; }
  if (filter && filter.startsWith('occasion-')) { showShopOccasion(filter.slice(9)); return; }
  activeFilters = { category: filter };
  renderSizeFilterChips(filter);
  showPage('shop', false);
  history.pushState({ type: 'shop', filter }, '', '#shop-' + filter);
}

// Shop by Occasion — which series (and premium fabrics) suit each occasion
const OCCASIONS = {
  festive: { label: 'Festive', cats: ['anarkali', 'long-frocks', 'frocks', 'co-ord-sets', 'a-line', 'kids-frocks', 'kids-skirt-top', 'kids-co-ords', 'mens-kurtas', 'boys-kurtas'] },
  pooja:   { label: 'Pooja / Temple', cats: ['straight-cut-kurtis', 'anarkali', 'long-frocks', 'skirts', 'kids-skirt-top', 'kids-frocks', 'mens-kurtas', 'boys-kurtas'] },
  casual:  { label: 'Casual Daily', cats: ['fusion-tops', 'straight-cut-kurtis', 'a-line', 'skirts', 'shirt', 'long-tops', 'jumpsuit', 'mini-kurtis', 'kids-co-ords', 'kids-frocks'] },
  wedding: { label: 'Wedding', cats: ['long-frocks', 'anarkali'], fabrics: /silk|narayanpet|mangalagiri|handloom|nizam|chanderi/i },
  office:  { label: 'Office Wear', cats: ['straight-cut-kurtis', 'a-line', 'co-ord-sets', 'long-tops', 'shirt', 'fusion-tops'], groups: ['women'] },
};
function matchesOccasion(product, key) {
  const o = OCCASIONS[key];
  if (!o) return true;
  if (o.groups && !o.groups.includes(product.group)) return false;
  return o.cats.includes(product.cat) || (o.fabrics ? o.fabrics.test(product.fabric) : false);
}
function showShopOccasion(key) {
  activeFilters = { occasion: key };
  renderSizeFilterChips(null);
  showPage('shop', false);
  history.pushState({ type: 'shop', filter: 'occasion-' + key }, '', '#shop-occasion-' + key);
}

// Women / Kids / Men "View All" — every series in that group
function showShopGroup(group) {
  activeFilters = { group };
  renderSizeFilterChips(null);
  showPage('shop', false);
  history.pushState({ type: 'shop', filter: group }, '', '#shop-' + group);
}

// ══════════════════════════════════════════
// PRODUCT CARD BUILDER
// ══════════════════════════════════════════
// Scarcity cue on cards. Measured against the live catalogue: 3 SKUs have no
// sizes left, 31 have one and 46 have two, so a threshold of 2 marks ~37% of
// the catalogue. Raise or lower this one number to tune how loud the signal is;
// badging too much is what made the NEW badge meaningless.
const LOW_STOCK_SIZE_THRESHOLD = 2;

// How many sizes of this SKU a shopper can actually buy right now.
// Untracked SKUs (inquiry-only pieces) return null: unknown, not zero.
function getAvailableSizeCount(product) {
  if (!inventoryLoaded || !product || !inventory.hasOwnProperty(product.sku)) return null;
  return (product.sizes || []).filter(size => getAvailableStock(product.sku, size) > 0).length;
}

function buildLowStockBadge(product) {
  const left = getAvailableSizeCount(product);
  if (left === null || left <= 0 || left > LOW_STOCK_SIZE_THRESHOLD) return '';
  return `<span class="badge-lowstock">Only ${left} size${left === 1 ? '' : 's'} left</span>`;
}

function buildProductCard(p) {
  const inWishlist = wishlist.some(w => w.id === p.id);
  const cartEnabled = canAddToCart(p);
  // Ungroup mode (category filter active): even reps render as standalone cards
  const treatAsGroup = p.isGroupRep && p.variantGroupKey && !activeFilters.category;

  // For group reps: display the first in-stock pattern; sold-out only if ALL patterns are out
  let displayPattern = null;
  let isSoldOut;
  if (treatAsGroup) {
    const grp = VARIANT_GROUPS[p.variantGroupKey];
    if (inventoryLoaded) {
      displayPattern = grp.patterns.find(pt => {
        const prod = products.find(x => x.sku === pt.sku);
        return !(prod && inventory.hasOwnProperty(pt.sku) && prod.sizes.every(s => getAvailableStock(pt.sku, s) === 0));
      }) || grp.patterns[0];
      isSoldOut = !grp.patterns.some(pt => {
        const prod = products.find(x => x.sku === pt.sku);
        return !(prod && inventory.hasOwnProperty(pt.sku) && prod.sizes.every(s => getAvailableStock(pt.sku, s) === 0));
      });
    } else {
      displayPattern = grp.patterns[0];
      isSoldOut = false;
    }
  } else {
    // Untracked SKUs (inquiry-only pieces with no stock row) count as sold out → "Request for Inquiry"
    isSoldOut = isFullySoldOut(p, true);
  }

  const cardImg      = displayPattern ? displayPattern.imgs[0] : p.image;
  const cardHoverImg = displayPattern ? (displayPattern.imgs[1] || displayPattern.imgs[0]) : (p.hoverImage || p.image);

  const headline = displayPattern ? displayPattern.name : p.title;
  const subtitle  = displayPattern ? `${p.series} · ${p.categoryLabel}` : `${p.series.replace(/^The /, '')} · ${p.sku}`;

  const badgeSoHTML = treatAsGroup
    ? `<span class="badge-so badge-inquiry card-so-badge"${isSoldOut ? '' : ' style="display:none"'}>Request for Inquiry</span>`
    : (isSoldOut ? `<span class="badge-so badge-inquiry">Request for Inquiry</span>` : '');

  const thumbsHTML = treatAsGroup
    ? `<div class="card-thumbs" onclick="event.stopPropagation()">
        ${VARIANT_GROUPS[p.variantGroupKey].patterns.map((pt) => {
          const isActive = displayPattern && pt.sku === displayPattern.sku;
          const ptProd = products.find(x => x.sku === pt.sku);
          const ptSoldOut = inventoryLoaded && ptProd && inventory.hasOwnProperty(pt.sku) && ptProd.sizes.every(s => getAvailableStock(pt.sku, s) === 0);
          return `<div class="card-thumb${isActive ? ' active' : ''}${ptSoldOut ? ' sold' : ''}" data-img="${pt.imgs[0]}" data-sku="${pt.sku}" data-sold-out="${ptSoldOut ? 'true' : 'false'}" title="${pt.name}"
            onmouseenter="cardSwatchEnter(this)"
            onmouseleave="cardSwatchLeave(this)"
            onclick="cardSwatchClick(this,'${pt.sku}',event)">
            <img src="${pt.imgs[0]}" alt="${pt.name}" loading="lazy"
                 onerror="this.parentElement.style.background='var(--teal-pale)'">
            ${ptSoldOut ? '<span class="thumb-sold-label">sold</span>' : ''}
          </div>`;
        }).join('')}
      </div>`
    : '';

  const inquiryHref = buildWhatsAppHref(`Hi AARK! I'd like to enquire about ${p.name} (${p.sku}). Is it available to order?\n\nView it here: https://aarkfusion.com/#product-${p.sku}`);
  const lowStockHTML = isSoldOut ? '' : buildLowStockBadge(displayPattern ? (products.find(x => x.sku === displayPattern.sku) || p) : p);
  const priceHTML = isSoldOut
    ? `<div class="card-inquiry"><a href="${inquiryHref}" target="_blank" onclick="event.stopPropagation()">${WA_ICON}Reach out for details via WhatsApp</a></div>`
    : `<div class="card-price">${getProductPriceLabel(p)}${lowStockHTML}</div>`;

  const cartButtonHTML = cartEnabled && !isSoldOut
    ? `<button class="product-action-btn add-cart" onclick="addToCart(${p.id})" title="Add to Cart">Add to Cart</button>`
    : '';
  const productUrl = `https://aarkfusion.com/#product-${p.sku}`;
  // Three cases: buyable (icon next to Add to Cart), out of stock (full-width "Enquire",
  // since there is no Add to Cart beside it), and price-on-request (full-width "WhatsApp").
  const waMessage = !cartEnabled
    ? `Hi! I'm interested in ${p.name} (${p.sku}). Please share the price and ordering details.\n\nView it here: ${productUrl}`
    : isSoldOut
      ? `Hi AARK! I'd like to enquire about ${p.name} (${p.sku}). Is it available to order?\n\nView it here: ${productUrl}`
      : `Hi! I'm interested in ${p.name} (${p.sku}) priced at ${getProductPriceLabel(p)}.\n\nView it here: ${productUrl}`;
  const whatsappButtonHTML = cartEnabled && !isSoldOut
    ? `<a class="product-action-btn whatsapp" href="${buildWhatsAppHref(waMessage)}" target="_blank" title="WhatsApp">${WA_ICON}</a>`
    : `<a class="product-action-btn whatsapp" style="flex:1;" href="${buildWhatsAppHref(waMessage)}" target="_blank" title="${isSoldOut ? 'Enquire on WhatsApp' : 'WhatsApp'}">${WA_ICON} ${isSoldOut ? 'Enquire' : 'WhatsApp'}</a>`;
  return `
  <div class="product-card${isSoldOut ? ' soldout' : ''}" data-href="#product-${p.sku}" onclick="openProduct(${p.id})">
    <div class="product-img-wrap">
      <img class="product-img-main" src="${cardImg}" alt="${headline}" loading="lazy"
           onerror="this.style.display='none';const fb=this.parentElement.querySelector('.img-fallback');if(fb)fb.style.display='flex';">
      <div class="img-fallback">${headline}</div>
      <img class="product-img-hover" src="${cardHoverImg}" alt="${headline}" loading="lazy">
      <div class="card-badges">
        ${badgeSoHTML}
        ${p.badge === 'new' && !isSoldOut ? '<span class="badge badge-new">New</span>' : ''}
        ${p.kidSafe ? '<span class="badge-kidsafe">Kids Safe</span>' : ''}
      </div>
      <div class="product-actions" onclick="event.stopPropagation()">
        <button class="product-action-btn wishlist ${inWishlist?'active':''}" onclick="toggleWishlist(${p.id},this)" title="Wishlist">${getHeartIconMarkup()}</button>
        ${cartButtonHTML}
        ${whatsappButtonHTML}
      </div>
    </div>
    <div class="card-info">
      <div class="card-print-name">${headline}</div>
      <div class="card-subtitle">${subtitle}</div>
      <div class="card-material">${p.fabric}</div>
      ${priceHTML}
      ${thumbsHTML}
    </div>
  </div>`;
}

function buildSearchResultItem(product) {
  return `
    <div class="search-result-item" onclick="openProductFromSearch(${product.id})">
      <div class="search-result-thumb">
        <img src="${product.image}" alt="${product.name}" loading="lazy">
      </div>
      <div class="search-result-copy">
        <div class="search-result-kicker">${product.categoryLabel}</div>
        <div class="search-result-name">${escapeHtml(product.name)}</div>
        <div class="search-result-meta">
          <span>${escapeHtml(product.series)}</span>
          <span>${product.sku}</span>
          <span class="search-result-price">${getProductPriceLabel(product)}</span>
        </div>
      </div>
      <div class="search-result-arrow">→</div>
    </div>
  `;
}

function getSearchTokens(query) {
  return query.toLowerCase().trim().split(/\s+/).filter(Boolean);
}

// Words a shopper might use for the people a piece is for. The catalogue only
// stores group = women | kids | men, so "girls frock" or "mens kurta" matched
// nothing before this.
const SEARCH_AUDIENCE_WORDS = {
  women: 'women womens ladies woman',
  kids:  'kids kid children child girls girl boys boy',
  men:   'men mens man gents',
};

// Deliberately conservative. Note kurti and kurta are NOT linked: here they are
// different garments (women's Kurti vs men's Kurta), and linking them made
// "mens kurta" return women's kurtis.
const SEARCH_SYNONYMS = {
  frock: ['dress', 'gown'],
  dress: ['frock'],
  gown:  ['frock'],
  coord: ['co-ord', 'set'],
  set:   ['co-ord', 'coord'],
  top:   ['tunic', 'blouse'],
  tunic: ['top'],
  palazzo: ['pant'],
  skirt: ['lehenga'],
};

function getSearchVariants(token) {
  return [token, ...(SEARCH_SYNONYMS[token] || [])];
}

// Match on a word start, not a bare substring. Plain `includes` meant the token
// "mens" matched the audience word "womens", so "mens kurta" returned women's
// kurtis. Anchoring to \b keeps plurals working ("kurti" still finds "Kurtis")
// while refusing mid-word hits.
function buildSearchMatcher(variant) {
  return new RegExp('\\b' + variant.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
}

// Occasion is derived, not stored — reuse the same rules the occasion views use
// so search and browsing can never disagree about what is "wedding" wear.
function getProductOccasionWords(product) {
  return Object.keys(OCCASIONS)
    .filter(key => matchesOccasion(product, key))
    .map(key => OCCASIONS[key].label)
    .join(' ');
}

// Searchable text split by field, so a fabric hit can outrank a fit-note hit.
function getProductSearchFields(product) {
  return {
    sku:    product.sku.toLowerCase(),
    name:   (product.name || '').toLowerCase(),
    fabric: (product.fabric || '').toLowerCase(),
    cat:    `${product.categoryLabel || ''} ${product.productLabel || ''} ${(product.cat || '').replace(/-/g, ' ')}`.toLowerCase(),
    series: `${product.series || ''} ${product.seriesEn || ''}`.toLowerCase(),
    occ:    getProductOccasionWords(product).toLowerCase(),
    aud:    (SEARCH_AUDIENCE_WORDS[product.group] || '').toLowerCase(),
    fit:    (product.fitNote || '').toLowerCase(),
  };
}

const SEARCH_FIELD_WEIGHTS = { sku: 100, name: 40, fabric: 34, cat: 30, series: 18, occ: 12, aud: 10, fit: 4 };

function getProductSearchText(product) {
  return Object.values(getProductSearchFields(product)).join(' ');
}

function searchProducts(query) {
  const q = query.trim().toLowerCase();
  if (!q) return [];

  const tokens = getSearchTokens(q);
  if (!tokens.length) return [];

  // Compile once per query rather than per product.
  const tokenMatchers = tokens.map(token => getSearchVariants(token).map(buildSearchMatcher));

  const scored = products.map(product => {
    const fields = getProductSearchFields(product);
    let matched = 0;
    let score = 0;

    for (const matchers of tokenMatchers) {
      let hit = false;
      for (const matcher of matchers) {
        for (const [field, weight] of Object.entries(SEARCH_FIELD_WEIGHTS)) {
          if (matcher.test(fields[field])) { score += weight; hit = true; }
        }
      }
      if (hit) matched++;
    }

    if (fields.sku === q) score += 500;
    if (fields.name.startsWith(tokens[0])) score += 25;
    score += Math.max(0, 20 - product.sequence);

    return { product, matched, score };
  }).filter(entry => entry.matched > 0);

  if (!scored.length) return [];

  // Prefer products matching every word. Only when nothing matches all of them
  // do we fall back to the best partial match, so "organic cotton" shows cotton
  // pieces instead of an empty page.
  const best = Math.max(...scored.map(entry => entry.matched));

  return scored
    .filter(entry => entry.matched === best)
    .sort((a, b) => b.score - a.score || a.product.name.localeCompare(b.product.name))
    .slice(0, SEARCH_RESULT_LIMIT)
    .map(entry => entry.product);
}

function getSearchSuggestions() {
  const featured = sortProductList(products.filter(product => product.featured), 'series');
  const newest = sortProductList(products.filter(product => product.badge === 'new'));
  const unique = [...featured, ...newest].filter(
    (product, index, list) => list.findIndex(item => item.id === product.id) === index
  );
  return unique.slice(0, 8);
}

function renderSearchResults(query = '') {
  const resultsWrap = document.getElementById('searchResultsWrap');
  const helperText = document.getElementById('searchHelperText');
  if (!resultsWrap || !helperText) return;

  const trimmed = query.trim();

  if (!trimmed) {
    const suggestions = getSearchSuggestions();
    helperText.innerHTML = `<strong>Search the catalog</strong> by product name, SKU, series, or category.`;
    resultsWrap.innerHTML = `
      <div class="search-section-label">Suggested Products</div>
      <div class="search-results">
        ${suggestions.map(buildSearchResultItem).join('')}
      </div>
    `;
    return;
  }

  const results = searchProducts(trimmed);
  const safeQuery = escapeHtml(trimmed);
  helperText.innerHTML = results.length
    ? `<strong>${results.length}</strong> result${results.length === 1 ? '' : 's'} for “${safeQuery}”.`
    : `No matches for <strong>“${safeQuery}”</strong>. Try a series name like Riju or a code like SC001.`;

  if (!results.length) {
    resultsWrap.innerHTML = `
      <div class="search-empty">
        <h4>No matching products yet</h4>
        <p>Try searching by series name, product code, category, or fabric. Examples: <strong>Riju</strong>, <strong>SC001</strong>, or <strong>Kids Frocks</strong>.</p>
      </div>
    `;
    return;
  }

  resultsWrap.innerHTML = `
    <div class="search-section-label">Search Results</div>
    <div class="search-results">
      ${results.map(buildSearchResultItem).join('')}
    </div>
  `;
}

function handleSearchInput(value) {
  renderSearchResults(value);
}

function handleSearchKeydown(event) {
  if (event.key !== 'Enter') return;

  const results = searchProducts(event.currentTarget?.value || '');
  if (!results.length) return;

  event.preventDefault();
  openProductFromSearch(results[0].id);
}

function openSearch(initialQuery = '') {
  const overlay = document.getElementById('searchOverlay');
  const input = document.getElementById('searchInput');
  if (!overlay || !input) return;

  document.getElementById('mobileNav').classList.remove('open');
  overlay.classList.add('open');
  input.value = initialQuery;
  renderSearchResults(initialQuery);

  setTimeout(() => {
    input.focus();
    if (initialQuery) input.select();
  }, 10);
}

function closeSearch() {
  const overlay = document.getElementById('searchOverlay');
  if (overlay) overlay.classList.remove('open');
}

function applySearchSuggestion(value) {
  openSearch(value);
}

function openProductFromSearch(id) {
  closeSearch();
  openProduct(id);
}

function isTypingTarget(target) {
  if (!target) return false;
  const tagName = target.tagName;
  return tagName === 'INPUT' || tagName === 'TEXTAREA' || tagName === 'SELECT' || target.isContentEditable;
}

// ══════════════════════════════════════════
// GRID INITIALIZERS
// ══════════════════════════════════════════
function initHomeGrids() {
  const el = document.getElementById('homeProductGrid');
  if (!el) return;
  // Newest in-stock arrivals (falls back to any in-stock pieces if nothing is new)
  const pool = products.filter(p => !p.isGroupHidden && !isFullySoldOut(p));
  const fresh = pool.filter(p => p.badge === 'new');
  const homeProducts = sortProductList(fresh.length >= 4 ? fresh : pool, 'newest').slice(0, 8);
  el.innerHTML = homeProducts.map(buildProductCard).join('');
}

function initShopGrid() {
  renderCategoryFilterChips();
  const filtered = getFilteredProducts();
  const emptyHTML = `<div style="grid-column:1/-1;background:white;border-radius:12px;padding:32px;text-align:center;box-shadow:var(--shadow-sm);">No products match those filters yet.</div>`;
  document.getElementById('shopProductGrid').innerHTML = filtered.length
    ? filtered.map(buildProductCard).join('')
    : emptyHTML;
  document.getElementById('shopResultCount').textContent = `Showing ${filtered.length} products`;
  updateFilterSheetLabels(filtered.length);
  document.querySelectorAll('.filter-chip').forEach(chip => {
    chip.classList.toggle(
      'selected',
      chip.dataset.filterType && activeFilters[chip.dataset.filterType] === chip.dataset.filterValue
    );
  });
  renderActiveFilters();
}

function initNewGrid() {
  const newProducts = sortProductList(products.filter(p => p.badge === 'new' && !p.isGroupHidden && !isFullySoldOut(p)));
  document.getElementById('newPageGrid').innerHTML = newProducts.map(buildProductCard).join('');
}

function initWishlistGrid() {
  if (wishlist.length === 0) {
    document.getElementById('wishlistGrid').innerHTML = '';
    document.getElementById('emptyWishlist').style.display = 'block';
  } else {
    document.getElementById('emptyWishlist').style.display = 'none';
    document.getElementById('wishlistGrid').innerHTML = wishlist.map(buildProductCard).join('');
  }
}

// ══════════════════════════════════════════
// PRODUCT DETAIL
// ══════════════════════════════════════════
function openProduct(id, addToHistory = true) {
  const p = products.find(x => x.id === id);
  if (!p) return;
  if (p.variantGroupKey) {
    openVariantProduct(p.variantGroupKey, addToHistory, p.sku);
    return;
  }
  currentProduct = p;
  currentGalleryIndex = 0;
  const cartEnabled = canAddToCart(p);
  const skuStock = inventoryLoaded ? inventory[p.sku] : undefined;
  const sizesHTML = p.sizes.map(s => {
    const outClass = inventoryLoaded && inventory.hasOwnProperty(p.sku) && getAvailableStock(p.sku, s) === 0 ? ' out' : '';
    return `<div class="size-opt${outClass}" onclick="selectSize(this,'${s}')">${s}</div>`;
  }).join('');
  const tagsHTML = p.tags.map(t => `<div class="detail-tag">${t}</div>`).join('');
  const _imgs = p.images || [p.image];
  const galleryHTML = _imgs.map((src, i) =>
    `<div class="gallery-slide" data-idx="${i}"><img src="${src}" alt="${p.name}" loading="${i === 0 ? 'eager' : 'lazy'}"></div>`
  ).join('\n      ');
  const thumbsHTML = _imgs.length > 1 ? _imgs.map((src, i) =>
    `<div class="gallery-thumb${i === 0 ? ' active' : ''}" data-idx="${i}"><img src="${src}" alt="${p.name}" loading="lazy"></div>`
  ).join('\n      ') : '';
  const dotsHTML = _imgs.length > 1 ? _imgs.map((_, i) =>
    `<div class="dot${i === 0 ? ' active' : ''}"></div>`
  ).join('\n      ') : '';
  const qtySectionHTML = cartEnabled ? `
      <div class="qty-row">
        <span class="qty-label">Quantity</span>
        <div class="qty-control">
          <button class="qty-btn" onclick="changeQty(-1)">−</button>
          <input class="qty-num" type="number" value="1" min="1" id="detailQty">
          <button class="qty-btn" onclick="changeQty(1)">+</button>
        </div>
      </div>
  ` : '';
  const inWishlist = wishlist.some(w => w.id === p.id);
  const detailInquiry = cartEnabled && isFullySoldOut(p, true);
  const ctaRowHTML = detailInquiry ? `
      <p id="sizeHint" style="font-size:0.78rem;color:var(--gold);letter-spacing:0.06em;text-transform:uppercase;margin-bottom:10px;font-weight:600;">Request for Inquiry</p>
      <div class="cta-row">
        <a class="btn btn-teal btn-lg" style="flex:1;display:inline-flex;align-items:center;justify-content:center;text-decoration:none;" href="${buildWhatsAppHref(`Hi AARK! I'd like to enquire about ${p.name} (${p.sku}). Is it available to order?\n\nView it here: https://aarkfusion.com/#product-${p.sku}`)}" target="_blank">${WA_ICON}Reach out for details via WhatsApp</a>
        <button id="detailWishlistBtn" class="product-action-btn wishlist${inWishlist ? ' active' : ''}" onclick="toggleWishlistFromDetail()" title="Add to Wishlist" style="width:48px;height:48px;flex-shrink:0;border-radius:var(--radius);">${getHeartIconMarkup()}</button>
      </div>
  ` : cartEnabled ? `
      <p id="sizeHint" style="font-size:0.78rem;color:var(--text-muted);letter-spacing:0.04em;text-transform:uppercase;margin-bottom:10px;">Select a size to continue</p>
      <div class="cta-row">
        <button class="btn btn-teal btn-lg" id="addToCartBtn" style="flex:1;" onclick="addToCartFromDetail()" disabled>Add to Cart</button>
        <button class="btn btn-primary btn-lg" id="buyNowBtn" style="flex:1;" onclick="buyNow()" disabled>Buy Now</button>
        <button id="detailWishlistBtn" class="product-action-btn wishlist${inWishlist ? ' active' : ''}" onclick="toggleWishlistFromDetail()" title="Add to Wishlist" style="width:48px;height:48px;flex-shrink:0;border-radius:var(--radius);">${getHeartIconMarkup()}</button>
      </div>
  ` : `
      <div style="background:var(--cream-dark);border-radius:12px;padding:14px 16px;font-size:0.84rem;color:var(--text-muted);margin-bottom:16px;display:flex;align-items:center;gap:12px;">
        <span style="flex:1;">Price for this piece is available on WhatsApp. Use the button below and mention product code <strong style="color:var(--text)">${p.sku}</strong>.</span>
        <button id="detailWishlistBtn" class="product-action-btn wishlist${inWishlist ? ' active' : ''}" onclick="toggleWishlistFromDetail()" title="Add to Wishlist" style="width:48px;height:48px;flex-shrink:0;border-radius:var(--radius);">${getHeartIconMarkup()}</button>
      </div>
  `;
  const productUrl = `https://aarkfusion.com/#product-${p.sku}`;
  const whatsappMessage = cartEnabled
    ? `Hi! I want to order ${p.name} (${p.sku}) priced at ${getProductPriceLabel(p)}.\n\nView it here: ${productUrl}`
    : `Hi! I'm interested in ${p.name} (${p.sku}). Please share the price and ordering details.\n\nView it here: ${productUrl}`;
  document.getElementById('productDetailContent').innerHTML = `
    <div class="gallery-wrapper">
      ${_imgs.length > 1 ? `<div class="thumb-strip">${thumbsHTML}</div>` : ''}
      <div class="gallery-center">
        <div class="gallery-scroll">
          ${galleryHTML}
        </div>
        ${_imgs.length > 1 ? `<div class="dot-rail">${dotsHTML}</div>` : ''}
      </div>
    </div>
    <div class="product-detail-info">
      <div class="detail-breadcrumb">
        <a href="/" onclick="event.preventDefault(); showPage('home')">Home</a><span>/</span>
        <a href="#shop" onclick="event.preventDefault(); showPage('shop')">Shop</a><span>/</span>
        <span style="color:var(--text)">${p.series}</span>
      </div>
      <div class="detail-cat">${p.series.replace(/^The /, '')} · ${p.categoryLabel}</div>
      <h1 class="detail-name">${p.title}</h1>
      <div class="detail-rating"><span>${p.sku}</span></div>
      <div class="detail-price">
        <span class="current">${getProductPriceLabel(p)}</span>
        ${canAddToCart(p) ? '<span class="tax-note">Inclusive of all taxes</span>' : ''}
      </div>
      <div class="detail-origin">Handcrafted in Hyderabad · Country of origin: India</div>
      <p class="detail-desc">${p.desc}</p>
      <div class="size-section">
        <div class="size-label">
          <span>Select Size</span>
          <span class="size-chart-link" onclick="openSizeModal()">Size Chart</span>
        </div>
        <div class="size-options">${sizesHTML}</div>
      </div>
      ${qtySectionHTML}
      ${ctaRowHTML}
      <a class="btn btn-whatsapp btn-full" style="margin-bottom:16px;" href="${buildWhatsAppHref(whatsappMessage)}" target="_blank">${WA_ICON}${cartEnabled ? ' Order on WhatsApp' : ' Ask on WhatsApp'}</a>
      <div class="accordion">
        <div class="accordion-item">
          <div class="accordion-header" onclick="toggleAccordion(this)"><span>Fabric & Care</span><span>▾</span></div>
          <div class="accordion-body">Fabric: ${p.fabric}<br>Machine wash cold or hand wash. Use mild detergent. Dry in shade. Avoid wringing. Iron on low heat from reverse side.</div>
        </div>
        <div class="accordion-item">
          <div class="accordion-header" onclick="toggleAccordion(this)"><span>Fit & Style Notes</span><span>▾</span></div>
          <div class="accordion-body">${p.fitNote} Refer to the size chart before ordering, especially for kids sizing and long-frock lengths.</div>
        </div>
        <div class="accordion-item">
          <div class="accordion-header" onclick="toggleAccordion(this)"><span>Delivery & Shipping</span><span>▾</span></div>
          <div class="accordion-body">${DELIVERY_BLURB}</div>
        </div>
        <div class="accordion-item">
          <div class="accordion-header" onclick="toggleAccordion(this)"><span>Return & Exchange Policy</span><span>▾</span></div>
          <div class="accordion-body">${RETURNS_BLURB}</div>
        </div>
      </div>
    </div>`;
  // Related products
  const related = getRelatedProducts(p, new Set([p.sku]));
  document.getElementById('relatedProductsGrid').innerHTML = related.map(buildProductCard).join('');
  showPage('product', false);
  initGallery();
  if (addToHistory) {
    history.pushState({ type: 'product', id }, '', '#product-' + p.sku);
  }
}

let currentGalleryIndex = 0;

// "You may also like": same garment type first, in-stock before sold-out, closest price,
// then topped up from the same shop group (women / kids / men). Never repeats a card.
function getRelatedProducts(p, excludeSkus, limit = 4) {
  const pool = products.filter(x => !excludeSkus.has(x.sku) && !x.isGroupHidden && x.group === p.group);
  const price = typeof p.price === 'number' && !Number.isNaN(p.price) ? p.price : null;
  const score = x => (isFullySoldOut(x) ? 1e7 : 0) + (x.cat === p.cat ? 0 : 1e6) +
                     (price != null && typeof x.price === 'number' && !Number.isNaN(x.price) ? Math.abs(x.price - price) : 5e5);
  return pool.sort((a, b) => score(a) - score(b)).slice(0, limit);
}

function cardSwatchEnter(swatch) {
  const card = swatch.closest('.product-card');
  if (!card) return;
  const main  = card.querySelector('.product-img-main');
  const hover = card.querySelector('.product-img-hover');
  if (main)  main.src  = swatch.dataset.img;
  if (hover) hover.src = swatch.dataset.img;
  const badge = card.querySelector('.card-so-badge');
  if (badge) badge.style.display = swatch.dataset.soldOut === 'true' ? '' : 'none';
}
function cardSwatchLeave(swatch) {
  const card = swatch.closest('.product-card');
  if (!card) return;
  const active = card.querySelector('.card-thumb.active') || card.querySelector('.card-thumb');
  if (!active) return;
  const main  = card.querySelector('.product-img-main');
  const hover = card.querySelector('.product-img-hover');
  if (main)  main.src  = active.dataset.img;
  if (hover) hover.src = active.dataset.img;
  const badge = card.querySelector('.card-so-badge');
  if (badge) badge.style.display = active.dataset.soldOut === 'true' ? '' : 'none';
}
function cardSwatchClick(swatch, sku, event) {
  event.stopPropagation();
  const card = swatch.closest('.product-card');
  if (card) card.querySelectorAll('.card-thumb').forEach(s => s.classList.remove('active'));
  swatch.classList.add('active');

  // On touch-only devices: switch the card image without navigating.
  // The main card image tap still navigates via the outer onclick.
  if (window.matchMedia('(hover: none) and (pointer: coarse)').matches) {
    const main  = card && card.querySelector('.product-img-main');
    const hover = card && card.querySelector('.product-img-hover');
    if (main)  main.src  = swatch.dataset.img;
    if (hover) hover.src = swatch.dataset.img;
    const badge = card && card.querySelector('.card-so-badge');
    if (badge) badge.style.display = swatch.dataset.soldOut === 'true' ? '' : 'none';
    return;
  }

  const groupKey = SKU_TO_VARIANT_GROUP[sku];
  if (groupKey) openVariantProduct(groupKey, true, sku);
}

function openVariantProduct(groupKey, addToHistory = true, initialSku = null) {
  const grp = VARIANT_GROUPS[groupKey];
  if (!grp) return;
  const repProduct = products.find(x => x.sku === grp.repSku);
  if (!repProduct) return;

  const initPattern = (initialSku && grp.patterns.find(pt => pt.sku === initialSku)) || grp.patterns[0];
  const initProduct = products.find(x => x.sku === initPattern.sku) || repProduct;

  currentProduct = initProduct;
  currentGalleryIndex = 0;
  const p = repProduct;
  const cartEnabled = canAddToCart(p);
  const inWishlist = wishlist.some(w => w.id === p.id);
  const productUrl = `https://aarkfusion.com/#product-${grp.repSku}`;
  function buildVariantWaMsg(prod, patternName) {
    return `Hi! I want to order ${prod.series} — ${patternName} (${prod.sku}) priced at ${getProductPriceLabel(prod)}.\n\nView here: ${productUrl}`;
  }
  const whatsappMessage = buildVariantWaMsg(initProduct, initPattern.name);

  const galleryHTML = initPattern.imgs.map((src, i) =>
    `<div class="gallery-slide" data-idx="${i}"><img src="${src}" alt="${p.series}" loading="${i === 0 ? 'eager' : 'lazy'}"></div>`
  ).join('\n      ');
  const vThumbsHTML = initPattern.imgs.length > 1 ? initPattern.imgs.map((src, i) =>
    `<div class="gallery-thumb${i === 0 ? ' active' : ''}" data-idx="${i}"><img src="${src}" alt="${initPattern.name}" loading="lazy"></div>`
  ).join('\n      ') : '';
  const vDotsHTML = initPattern.imgs.length > 1 ? initPattern.imgs.map((_, i) =>
    `<div class="dot${i === 0 ? ' active' : ''}"></div>`
  ).join('\n      ') : '';

  const swatchesHTML = grp.patterns.map((pt) => {
    const prod = products.find(x => x.sku === pt.sku);
    const isSoldOut = inventoryLoaded && inventory.hasOwnProperty(pt.sku) && prod &&
      prod.sizes.every(s => getAvailableStock(pt.sku, s) === 0);
    const isInit = pt.sku === initPattern.sku;
    return `<div class="pick-item${isInit ? ' active' : ''}" onclick="switchVariant('${pt.sku}', this)">
      <div class="pick-thumb${isSoldOut ? ' pick-soldout' : ''}"><img src="${pt.imgs[0]}" alt="${pt.name}" loading="lazy"></div>
      <div class="pick-name">${pt.name}</div>
    </div>`;
  }).join('');

  const sizesHTML = initProduct.sizes.map(s => {
    const outClass = inventoryLoaded && inventory.hasOwnProperty(initProduct.sku) && getAvailableStock(initProduct.sku, s) === 0 ? ' out' : '';
    return `<div class="size-opt${outClass}" onclick="selectSize(this,'${s}')">${s}</div>`;
  }).join('');

  const qtySectionHTML = cartEnabled ? `
      <div class="qty-row">
        <span class="qty-label">Quantity</span>
        <div class="qty-control">
          <button class="qty-btn" onclick="changeQty(-1)">−</button>
          <input class="qty-num" type="number" value="1" min="1" id="detailQty">
          <button class="qty-btn" onclick="changeQty(1)">+</button>
        </div>
      </div>
  ` : '';

  const ctaRowHTML = cartEnabled ? `
      <p id="sizeHint" style="font-size:0.78rem;color:var(--text-muted);letter-spacing:0.04em;text-transform:uppercase;margin-bottom:10px;">Select a size to continue</p>
      <div class="cta-row">
        <button class="btn btn-teal btn-lg" id="addToCartBtn" style="flex:1;" onclick="addToCartFromDetail()" disabled>Add to Cart</button>
        <button class="btn btn-primary btn-lg" id="buyNowBtn" style="flex:1;" onclick="buyNow()" disabled>Buy Now</button>
        <button id="detailWishlistBtn" class="product-action-btn wishlist${inWishlist ? ' active' : ''}" onclick="toggleWishlistFromDetail()" title="Add to Wishlist" style="width:48px;height:48px;flex-shrink:0;border-radius:var(--radius);">${getHeartIconMarkup()}</button>
      </div>
  ` : '';

  const tagsHTML = initProduct.tags.map(t => `<div class="detail-tag">${t}</div>`).join('');

  document.getElementById('productDetailContent').innerHTML = `
    <div class="gallery-wrapper" id="variantGallery">
      ${initPattern.imgs.length > 1 ? `<div class="thumb-strip">${vThumbsHTML}</div>` : ''}
      <div class="gallery-center">
        <div class="gallery-scroll">
          ${galleryHTML}
        </div>
        ${initPattern.imgs.length > 1 ? `<div class="dot-rail">${vDotsHTML}</div>` : ''}
      </div>
    </div>
    <div class="product-detail-info">
      <div class="detail-breadcrumb">
        <a href="/" onclick="event.preventDefault(); showPage('home')">Home</a><span>/</span>
        <a href="#shop" onclick="event.preventDefault(); showPage('shop')">Shop</a><span>/</span>
        <span style="color:var(--text)">${p.series}</span>
      </div>
      <div class="detail-cat">${p.categoryLabel}</div>
      <h1 class="detail-name">${p.series}</h1>
      <div class="detail-price">
        <span class="current" id="detailPrice">${getProductPriceLabel(initProduct)}</span>
        <span class="tax-note">Inclusive of all taxes</span>
      </div>
      <div class="detail-origin">Handcrafted in Hyderabad · Country of origin: India</div>
      <p class="detail-desc">${p.desc}</p>
      <div class="pick-section">
        <div class="pick-label-row">
          <span class="pick-label-text">Pattern</span>
          <span class="pick-active-name" id="activePatternName">${initPattern.name} <span style="color:var(--text-muted);font-weight:400;font-size:0.85em;">(${initProduct.sku})</span></span>
        </div>
        <div class="pick-row" id="variantSwatches">
          ${swatchesHTML}
        </div>
      </div>
      <div class="size-section">
        <div class="size-label">
          <span>Select Size</span>
          <span class="size-chart-link" onclick="openSizeModal()">Size Chart</span>
        </div>
        <div class="size-options">${sizesHTML}</div>
      </div>
      ${qtySectionHTML}
      ${ctaRowHTML}
      <a class="btn btn-whatsapp btn-full" id="detailWaBtn" data-url="${productUrl}" data-series="${p.series}" style="margin-bottom:16px;" href="${buildWhatsAppHref(whatsappMessage)}" target="_blank">${WA_ICON} Order on WhatsApp</a>
      <div class="accordion">
        <div class="accordion-item">
          <div class="accordion-header" onclick="toggleAccordion(this)"><span>Fabric & Care</span><span>▾</span></div>
          <div class="accordion-body">Fabric: ${p.fabric}<br>Machine wash cold or hand wash. Use mild detergent. Dry in shade. Avoid wringing. Iron on low heat from reverse side.</div>
        </div>
        <div class="accordion-item">
          <div class="accordion-header" onclick="toggleAccordion(this)"><span>Fit & Style Notes</span><span>▾</span></div>
          <div class="accordion-body">${p.fitNote} Refer to the size chart before ordering.</div>
        </div>
        <div class="accordion-item">
          <div class="accordion-header" onclick="toggleAccordion(this)"><span>Delivery & Shipping</span><span>▾</span></div>
          <div class="accordion-body">${DELIVERY_BLURB}</div>
        </div>
        <div class="accordion-item">
          <div class="accordion-header" onclick="toggleAccordion(this)"><span>Return & Exchange Policy</span><span>▾</span></div>
          <div class="accordion-body">${RETURNS_BLURB}</div>
        </div>
      </div>
    </div>`;

  const groupSkus = new Set(grp.patterns.map(pt => pt.sku));
  const related = getRelatedProducts(p, groupSkus);
  document.getElementById('relatedProductsGrid').innerHTML = related.map(buildProductCard).join('');
  showPage('product', false);
  initGallery();
  if (addToHistory) {
    const activeSku = (initialSku && grp.patterns.find(pt => pt.sku === initialSku)) ? initialSku : repProduct.sku;
    history.pushState({ type: 'product', id: repProduct.id }, '', '#product-' + activeSku);
  }
}

function switchVariant(sku, el) {
  const groupKey = SKU_TO_VARIANT_GROUP[sku];
  if (!groupKey) return;
  const grp = VARIANT_GROUPS[groupKey];
  const pattern = grp.patterns.find(pt => pt.sku === sku);
  if (!pattern) return;

  const prod = products.find(x => x.sku === sku);
  if (prod) {
    currentProduct = prod;
    currentGalleryIndex = 0;
  }

  document.querySelectorAll('#variantSwatches .pick-item').forEach(s => s.classList.remove('active'));
  el.classList.add('active');

  const nameEl = document.getElementById('activePatternName');
  if (nameEl) nameEl.innerHTML = pattern.name + ' <span style="color:var(--text-muted);font-weight:400;font-size:0.85em;">(' + sku + ')</span>';

  const wrapper = document.getElementById('variantGallery');
  if (wrapper) {
    const thumbStrip = wrapper.querySelector('.thumb-strip');
    const scrollEl = wrapper.querySelector('.gallery-scroll');
    const dotRail = wrapper.querySelector('.dot-rail');
    const showStrip = pattern.imgs.length > 1;
    if (scrollEl) {
      scrollEl.innerHTML = pattern.imgs.map((src, i) =>
        `<div class="gallery-slide" data-idx="${i}"><img src="${src}" alt="${pattern.name}" loading="${i === 0 ? 'eager' : 'lazy'}"></div>`
      ).join('');
      scrollEl.scrollTop = 0;
    }
    if (thumbStrip) {
      thumbStrip.style.display = showStrip ? '' : 'none';
      thumbStrip.innerHTML = pattern.imgs.map((src, i) =>
        `<div class="gallery-thumb${i === 0 ? ' active' : ''}" data-idx="${i}"><img src="${src}" alt="${pattern.name}" loading="lazy"></div>`
      ).join('');
    }
    if (dotRail) {
      dotRail.style.display = showStrip ? '' : 'none';
      dotRail.innerHTML = pattern.imgs.map((_, i) =>
        `<div class="dot${i === 0 ? ' active' : ''}"></div>`
      ).join('');
    }
    initGallery();
  }

  document.querySelectorAll('.size-opt').forEach(s => s.classList.remove('active'));
  const atc = document.getElementById('addToCartBtn');
  const bn  = document.getElementById('buyNowBtn');
  const hint = document.getElementById('sizeHint');
  if (atc) atc.disabled = true;
  if (bn)  bn.disabled  = true;
  if (hint) hint.style.display = '';
  if (prod) refreshSizeAvailability(prod);

  const waBtn = document.getElementById('detailWaBtn');
  if (waBtn && prod) {
    const url = waBtn.dataset.url || '';
    const series = waBtn.dataset.series || prod.series;
    const newMsg = `Hi! I want to order ${series} — ${pattern.name} (${prod.sku}) priced at ${getProductPriceLabel(prod)}.\n\nView here: ${url}`;
    waBtn.href = buildWhatsAppHref(newMsg);
  }

  const tagsEl = document.getElementById('detailTags');
  if (tagsEl && prod) {
    tagsEl.innerHTML = prod.tags.map(t => `<div class="detail-tag">${t}</div>`).join('');
  }

  const priceEl = document.getElementById('detailPrice');
  if (priceEl && prod) {
    priceEl.textContent = getProductPriceLabel(prod);
  }

  // Reflect the active swatch in the URL so refresh restores this exact variant.
  // replaceState (not pushState) so each swatch click doesn't add a back-button entry.
  if (prod) {
    history.replaceState({ type: 'product', id: prod.id }, '', '#product-' + sku);
  }
}

function selectProductImage(index) {
  if (!currentProduct) return;
  const images = currentProduct.images || [currentProduct.image];
  currentGalleryIndex = (index + images.length) % images.length;
  const mainImage = document.getElementById('detailMainImage');
  if (mainImage && images[currentGalleryIndex]) {
    mainImage.src = images[currentGalleryIndex];
  }
  document.querySelectorAll('.thumb').forEach((thumb, i) => {
    thumb.classList.toggle('active', i === currentGalleryIndex);
  });
}

function galleryStep(dir) {
  if (!currentProduct) return;
  const images = currentProduct.images || [currentProduct.image];
  if (images.length < 2) return;
  selectProductImage(currentGalleryIndex + dir);
}

function initGallery() {
  const wrapper = document.querySelector('#productDetailContent .gallery-wrapper');
  if (!wrapper) return;
  const scrollEl = wrapper.querySelector('.gallery-scroll');
  if (!scrollEl) return;
  const slides = scrollEl.querySelectorAll('.gallery-slide');
  if (!slides.length) return;

  const fadeIo = new IntersectionObserver((entries) => {
    entries.forEach(e => { if (e.isIntersecting) e.target.classList.add('visible'); });
  }, { threshold: 0.12, root: scrollEl });
  slides.forEach(s => fadeIo.observe(s));

  const thumbs = wrapper.querySelectorAll('.gallery-thumb');
  const dots = wrapper.querySelectorAll('.dot-rail .dot');
  if (thumbs.length > 1) {
    function setGalleryActive(idx) {
      thumbs.forEach((t, i) => t.classList.toggle('active', i === idx));
      dots.forEach((d, i) => d.classList.toggle('active', i === idx));
    }
    const syncIo = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) setGalleryActive(Number(entry.target.dataset.idx));
      });
    }, { root: scrollEl, threshold: 0.5 });
    slides.forEach(s => syncIo.observe(s));
    thumbs.forEach(thumb => {
      thumb.addEventListener('click', () => {
        const idx = Number(thumb.dataset.idx);
        slides[idx]?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        setGalleryActive(idx);
      });
    });
  }
}

function selectSize(el, size) {
  if (el.classList.contains('out')) {
    showToast(`Size ${size} is sold out`, 'error');
    return;
  }
  document.querySelectorAll('.size-opt').forEach(s => s.classList.remove('active'));
  el.classList.add('active');
  if (currentProduct && currentProduct.priceBySize) {
    const priceEl = document.querySelector('.detail-price .current');
    if (priceEl) priceEl.textContent = getProductPriceLabel(currentProduct, size);
  }
  const hint = document.getElementById('sizeHint');
  if (hint) hint.style.display = 'none';
  const atc = document.getElementById('addToCartBtn');
  const bn  = document.getElementById('buyNowBtn');
  if (atc) atc.disabled = false;
  if (bn)  bn.disabled  = false;
}
function refreshSizeAvailability(p) {
  document.querySelectorAll('.size-opt').forEach(el => {
    const size = el.textContent.trim();
    const avail = getAvailableStock(p.sku, size);
    if (avail === 0) {
      el.classList.add('out');
      if (el.classList.contains('active')) {
        el.classList.remove('active');
        const atc = document.getElementById('addToCartBtn');
        const bn  = document.getElementById('buyNowBtn');
        if (atc) atc.disabled = true;
        if (bn)  bn.disabled  = true;
        const hint = document.getElementById('sizeHint');
        if (hint) hint.style.display = '';
      }
    } else {
      el.classList.remove('out');
    }
  });
}
function changeQty(delta) {
  const inp = document.getElementById('detailQty');
  const val = parseInt(inp.value) + delta;
  const selectedSize = document.querySelector('.size-opt.active')?.textContent;
  const max = (inventoryLoaded && currentProduct && selectedSize)
    ? getAvailableStock(currentProduct.sku, selectedSize)
    : 99;
  inp.value = Math.max(1, Math.min(val, max));
}
function toggleAccordion(header) {
  const body = header.nextElementSibling;
  body.classList.toggle('open');
}

// ══════════════════════════════════════════
// CART
// ══════════════════════════════════════════
function openCart() {
  document.getElementById('cartOverlay').classList.add('open');
  document.getElementById('cartSidebar').classList.add('open');
  renderCart();
}
function closeCart() {
  document.getElementById('cartOverlay').classList.remove('open');
  document.getElementById('cartSidebar').classList.remove('open');
}
function renderCart() {
  const body   = document.getElementById('cartBody');
  const footer = document.getElementById('cartFooter');

  if (cart.length === 0) {
    body.innerHTML = `<div class="empty-cart"><div class="empty-cart-icon">🛒</div><p>Your cart is empty</p><button class="btn btn-teal" onclick="closeCart();showPage('shop')">Start Shopping</button></div>`;
    footer.innerHTML = '';
    document.getElementById('cartBadge').textContent = 0;
    return;
  }

  body.innerHTML = cart.map((item, i) => `
    <div class="cart-item">
      <div class="cart-item-img"><img src="${item.image}" alt="${item.name}"></div>
      <div class="cart-item-info">
        <div class="cart-item-name">${item.name}</div>
        <div class="cart-item-meta">${item.sku} • Size: ${item.selectedSize || getDefaultSize(item)} • ${item.fabric}</div>
        <div class="cart-item-price">${formatINR(item.price * item.qty)}</div>
        <div class="cart-item-controls">
          <div class="cart-qty">
            <button onclick="updateCartQty(${i},-1)">−</button>
            <span>${item.qty}</span>
            <button onclick="updateCartQty(${i},1)">+</button>
          </div>
          <span class="cart-remove" onclick="removeFromCart(${i})">Remove</span>
        </div>
      </div>
    </div>`).join('');

  const subtotal = cart.reduce((sum, item) => sum + (Number(item.price) || 0) * item.qty, 0);
  const shipping = getCartShipping(subtotal);
  const total    = subtotal + shipping;
  const gst      = cartGst(cart, shipping);

  const shippingHTML = shipping === 0
    ? `<span style="color:var(--teal)">Free</span>`
    : formatINR(shipping);

  const waMsg = `Hi! I'd like to order ${cart.map(item => `${item.sku} (${item.selectedSize}, qty:${item.qty})`).join(', ')}.`;

  footer.innerHTML = `
    <div class="cart-summary-rows">
      <div class="cart-summary-row row-subtotal"><span>Subtotal</span><span>${formatINR(subtotal)}</span></div>
      <div class="cart-summary-row row-shipping"><span>Shipping</span><span>${shippingHTML}</span></div>
      <div class="cart-summary-row row-total"><span>Total</span><span>${formatINR(total)}</span></div>
    </div>
    <div class="cart-tax-note">Inclusive of GST ${formatINRPaise(gst.total)}</div>
    <button class="btn btn-teal btn-full" style="margin-top:12px;" onclick="checkout()">Proceed to Checkout →</button>
    <a class="btn btn-whatsapp btn-full" style="margin-top:8px;" href="${buildWhatsAppHref(waMsg)}" target="_blank">${WA_ICON} Order via WhatsApp</a>`;

  document.getElementById('cartBadge').textContent = cart.reduce((s, c) => s + c.qty, 0);
}

function saveCart() {
  try {
    const toSave = cart.map(item => ({
      id: item.id, name: item.name, sku: item.sku, price: item.price,
      qty: item.qty, selectedSize: item.selectedSize, fabric: item.fabric,
      image: item.image, series: item.series,
    }));
    localStorage.setItem('aark_cart', JSON.stringify(toSave));
  } catch(e) {}
}
function loadCartFromStorage() {
  try {
    const raw = localStorage.getItem('aark_cart');
    if (raw) cart = JSON.parse(raw);
  } catch(e) {}
}
function updateCartQty(index, delta) {
  const item = cart[index];
  const newQty = item.qty + delta;
  if (newQty < 1) { removeFromCart(index); return; }
  if (delta > 0 && inventoryLoaded) {
    const avail = getAvailableStock(item.sku, item.selectedSize);
    if (avail <= 0) { showToast('No more stock available for this size', 'error'); return; }
  }
  cart[index].qty = newQty;
  renderCart(); saveCart();
  if (currentProduct) refreshSizeAvailability(currentProduct);
}
function removeFromCart(index) {
  cart.splice(index, 1);
  renderCart(); saveCart();
  if (currentProduct) refreshSizeAvailability(currentProduct);
  showToast('Removed from cart', 'success');
}
function addToCart(id) {
  const p = products.find(x => x.id === id);
  if (!p) return;
  if (!canAddToCart(p)) {
    window.open(buildWhatsAppHref(`Hi! I'm interested in ${p.name} (${p.sku}). Please share the price and ordering details.`), '_blank');
    showToast('Price available on WhatsApp for this style', 'success');
    return;
  }
  openProduct(id);
  showToast('Pick a size to add to cart', 'info');
}
function addToCartFromDetail() {
  if (!currentProduct) return;
  if (!canAddToCart(currentProduct)) {
    window.open(buildWhatsAppHref(`Hi! I'm interested in ${currentProduct.name} (${currentProduct.sku}). Please share the price and ordering details.`), '_blank');
    showToast('Shared on WhatsApp for pricing', 'success');
    return;
  }
  const selectedSize = document.querySelector('.size-opt.active')?.textContent;
  if (!selectedSize) { showToast('Please select a size', 'info'); return; }
  const reqQty = parseInt(document.getElementById('detailQty')?.value || 1);
  const avail  = inventoryLoaded ? getAvailableStock(currentProduct.sku, selectedSize) : reqQty;
  if (inventoryLoaded && avail <= 0) {
    showToast(`Size ${selectedSize} is out of stock`, 'error');
    return;
  }
  const addQty = inventoryLoaded ? Math.min(reqQty, avail) : reqQty;
  const existing = cart.find(c => c.id === currentProduct.id && c.selectedSize === selectedSize);
  if (existing) { existing.qty += addQty; } else { cart.push({ ...currentProduct, price: getPriceForSize(currentProduct, selectedSize), qty: addQty, selectedSize }); }
  renderCart(); saveCart();
  refreshSizeAvailability(currentProduct);
  if (addQty < reqQty) showToast(`Only ${addQty} in stock — added to cart`, 'info');
  else showToast(`${currentProduct.name} added to cart 🛒`, 'success');
}
function buyNow() {
  if (!currentProduct) return;
  if (!canAddToCart(currentProduct)) {
    window.open(buildWhatsAppHref(`Hi! I'm interested in ${currentProduct.name} (${currentProduct.sku}). Please share the price and ordering details.`), '_blank');
    return;
  }
  const selectedSize = document.querySelector('.size-opt.active')?.textContent;
  if (!selectedSize) { showToast('Please select a size', 'info'); return; }
  const reqQty = parseInt(document.getElementById('detailQty')?.value || 1);
  const avail  = inventoryLoaded ? getAvailableStock(currentProduct.sku, selectedSize) : reqQty;
  const qty    = inventoryLoaded ? Math.min(reqQty, avail) : reqQty;
  try {
    localStorage.setItem('aark_buynow', JSON.stringify([{
      id: currentProduct.id, name: currentProduct.name, sku: currentProduct.sku,
      price: getPriceForSize(currentProduct, selectedSize), qty, selectedSize,
      fabric: currentProduct.fabric, image: currentProduct.image, series: currentProduct.series,
    }]));
  } catch(e) {}
  window.location.href = 'checkout.html?buynow=1';
}
function checkout() {
  saveCart();
  closeCart();
  window.location.href = 'checkout.html';
}

// ══════════════════════════════════════════
// WISHLIST
// ══════════════════════════════════════════
function toggleWishlist(id, btn) {
  const p = products.find(x => x.id === id);
  const idx = wishlist.findIndex(w => w.id === id);
  if (idx > -1) {
    wishlist.splice(idx, 1);
    btn.classList.remove('active');
    showToast(`Removed from wishlist`, 'success');
  } else {
    wishlist.push(p);
    btn.classList.add('active');
    showToast(`${p.name} saved to wishlist ❤️`, 'success');
  }
}
function toggleWishlistFromDetail() {
  if (!currentProduct) return;
  const btn = document.getElementById('detailWishlistBtn');
  toggleWishlist(currentProduct.id, btn);
}

// ══════════════════════════════════════════
// FILTERS
// ══════════════════════════════════════════
function toggleFilter(chip, type, value) {
  if (activeFilters[type] === value) {
    delete activeFilters[type];
  } else {
    activeFilters[type] = value;
  }
  if (type === 'category') {
    delete activeFilters.size;       // clear size — kids/adult sizes don't overlap
    delete activeFilters.group;      // a specific series replaces the Women/Kids/Men view
    renderSizeFilterChips(activeFilters.category);
  }
  initShopGrid();
}

function openFilterSheet() {
  document.getElementById('shopSidebar')?.classList.add('open');
  document.getElementById('filterSheetOverlay')?.classList.add('open');
  document.body.style.overflow = 'hidden';
}
function closeFilterSheet() {
  document.getElementById('shopSidebar')?.classList.remove('open');
  document.getElementById('filterSheetOverlay')?.classList.remove('open');
  document.body.style.overflow = '';
}
function updateFilterSheetLabels(count) {
  const n = ['category', 'size', 'group', 'occasion'].filter(k => activeFilters[k]).length;
  const badge = document.getElementById('shopFilterCount');
  if (badge) badge.textContent = n ? String(n) : '';
  const apply = document.getElementById('filterSheetApply');
  if (apply) apply.textContent = `Show ${count} product${count === 1 ? '' : 's'}`;
}

function clearSingleFilter(type) {
  delete activeFilters[type];
  initShopGrid();
}

function renderActiveFilters() {
  const activeFilterEl = document.getElementById('activeFilters');
  if (!activeFilterEl) return;

  const filters = [];

  if (activeFilters.category) {
    const label = document.querySelector(`.filter-chip[data-filter-type="category"][data-filter-value="${activeFilters.category}"]`)?.textContent || activeFilters.category;
    filters.push({ type: 'category', label });
  }

  if (activeFilters.group) {
    filters.push({ type: 'group', label: GROUP_LABEL[activeFilters.group] || activeFilters.group });
  }

  if (activeFilters.occasion && OCCASIONS[activeFilters.occasion]) {
    filters.push({ type: 'occasion', label: OCCASIONS[activeFilters.occasion].label });
  }

  if (activeFilters.size) {
    filters.push({ type: 'size', label: `Size: ${activeFilters.size}` });
  }

  activeFilterEl.innerHTML = filters.map(filter => `
    <div class="active-filter-tag" onclick="clearSingleFilter('${filter.type}')">
      ${filter.label} ✕
    </div>
  `).join('');
}

function clearFilters() {
  activeFilters = {};
  renderSizeFilterChips(null);      // reset to adult sizes
  document.querySelectorAll('.filter-chip').forEach(c => c.classList.remove('selected'));
  initShopGrid();
}
function sortProducts(val) {
  currentSort = val;
  initShopGrid();
}

// ══════════════════════════════════════════
// MODALS
// ══════════════════════════════════════════
// Product-page size guide shows the chart for the product's group (women / kids / men)
let _sizeModalWomenHTML = null;
function openSizeModal() {
  const modal = document.getElementById('sizeModal');
  const body = modal && modal.querySelector('.modal-body');
  if (body) {
    if (_sizeModalWomenHTML === null) _sizeModalWomenHTML = body.innerHTML;
    const group = currentProduct && currentProduct.group;
    const src = group === 'kids' ? document.getElementById('sizeTab-kids')
              : group === 'men'  ? document.getElementById('sizeTab-mens') : null;
    body.innerHTML = src ? src.innerHTML : _sizeModalWomenHTML;
  }
  modal.classList.add('open');
}
function closeSizeModal() { document.getElementById('sizeModal').classList.remove('open'); }

// ══════════════════════════════════════════
// FAQ TOGGLE
// ══════════════════════════════════════════
function toggleFaq(q) {
  const a = q.nextElementSibling;
  q.classList.toggle('open');
  a.classList.toggle('open');
}

// ══════════════════════════════════════════
// SIZE CHART TABS
// ══════════════════════════════════════════
function switchSizeTab(tab, name) {
  document.querySelectorAll('.modal-tab').forEach(t => t.classList.remove('active'));
  tab.classList.add('active');
  ['women','kids','mens'].forEach(n => {
    const el = document.getElementById('sizeTab-' + n);
    if (el) el.style.display = n === name ? 'block' : 'none';
  });
}

// ══════════════════════════════════════════
// TOAST
// ══════════════════════════════════════════
function showToast(msg, type = 'success') {
  const container = document.getElementById('toastContainer');
  const toast = document.createElement('div');
  toast.className = `toast ${type}`;
  const icon = type === 'success' ? '✅' : type === 'info' ? 'ℹ️' : '❌';
  toast.innerHTML = `<span class="toast-icon">${icon}</span><span>${msg}</span>`;
  container.appendChild(toast);
  setTimeout(() => toast.remove(), 3000);
}

// ══════════════════════════════════════════
// MOBILE NAV
// ══════════════════════════════════════════
function toggleMobileNav() {
  document.getElementById('mobileNav').classList.toggle('open');
}

function openSideMenu() {
  document.getElementById('sideMenu').classList.add('open');
  document.getElementById('sideMenuOverlay').classList.add('open');
  document.body.style.overflow = 'hidden';
}
function closeSideMenu() {
  document.getElementById('sideMenu').classList.remove('open');
  document.getElementById('sideMenuOverlay').classList.remove('open');
  document.body.style.overflow = '';
  closeSubmenu();
}
function isMobileNav() { return window.matchMedia('(max-width: 768px)').matches; }
function openSubmenu(name) {
  document.querySelectorAll('.sm-sub-section').forEach(el => el.classList.remove('active'));
  const target = document.getElementById('smSub-' + name);
  if (target) target.classList.add('active');
  const sub = document.getElementById('sideSubmenu');
  if (isMobileNav()) {
    sub.style.transform = 'translateX(0)';
  } else {
    const menuWidth = document.getElementById('sideMenu').offsetWidth;
    sub.style.transform = `translateX(${menuWidth}px)`;
  }
}
function closeSubmenu() {
  document.querySelectorAll('.sm-sub-section').forEach(el => el.classList.remove('active'));
  const sub = document.getElementById('sideSubmenu');
  if (sub) sub.style.transform = 'translateX(-100%)';
}
let _submenuTimer = null;
function openSubmenuHover(name) { if (isMobileNav()) return; clearTimeout(_submenuTimer); openSubmenu(name); }
function closeSubmenuHover() { if (isMobileNav()) return; _submenuTimer = setTimeout(closeSubmenu, 200); }
function cancelCloseSubmenu() { if (isMobileNav()) return; clearTimeout(_submenuTimer); }
function navOrSubmenu(name, action) {
  if (isMobileNav()) { openSubmenu(name); return; }
  closeSideMenu();
  if (action === 'shop') { clearFilters(); showPage('shop'); }
  else if (action === 'kids') { showShopGroup('kids'); }
  else if (action === 'men') { showShopGroup('men'); }
  else if (action === 'collections') { showPage('collections'); }
}
function showCollectionsFiltered(group) {
  showPage('collections');
  document.querySelectorAll('.coll-card[data-group]').forEach(c => {
    c.style.display = (c.dataset.group === group) ? '' : 'none';
  });
}

// ══════════════════════════════════════════
// SCROLL HEADER
// ══════════════════════════════════════════
function updateNavScroll(y) {
  const header = document.getElementById('header');
  const onHome = document.getElementById('page-home').classList.contains('active');
  if (y > 80) {
    header.classList.add('scrolled');
    document.body.classList.add('nav-scrolled');
    document.body.classList.add('nav-solid');
  } else if (y < 60) {
    header.classList.remove('scrolled');
    document.body.classList.remove('nav-scrolled');
    // header stays solid teal at all scroll positions
  }
}
window.addEventListener('scroll', () => updateNavScroll(window.scrollY));

// ══════════════════════════════════════════
// NEWSLETTER
// ══════════════════════════════════════════
function subscribeEmail() {
  const email = document.getElementById('emailInput').value;
  if (email && email.includes('@')) {
    showToast('Subscribed! Welcome to AARK 🌿', 'success');
    document.getElementById('emailInput').value = '';
  } else {
    showToast('Please enter a valid email', 'error');
  }
}

function setupContactForm() {}

function setContactSubmitLoading(isLoading) {
  const button = document.getElementById('contactSubmitBtn');
  if (!button) return;
  if (!button.dataset.defaultLabel) button.dataset.defaultLabel = button.innerHTML;
  button.disabled = isLoading;
  button.innerHTML = isLoading ? 'Sending...' : button.dataset.defaultLabel;
}

async function sendContactForm(event) {
  if (event) event.preventDefault();
  const form = document.getElementById('contactForm');
  if (!form || isSubmittingContactForm) return false;
  if (!form.reportValidity()) return false;

  // Honeypot check
  const honey = document.getElementById('contactWebsite');
  if (honey && honey.value) return false;

  isSubmittingContactForm = true;
  setContactSubmitLoading(true);

  const payload = {
    name:         document.getElementById('contactName').value.trim(),
    email:        document.getElementById('contactEmail').value.trim(),
    phone:        document.getElementById('contactPhone').value.trim(),
    subject:      document.getElementById('contactSubject').value,
    message:      document.getElementById('contactMessage').value.trim(),
    submitted_at: new Date().toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' }),
  };

  try {
    const res = await fetch(`${BACKEND_URL}/contact`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const result = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(result.error || 'Message could not be sent.');
    form.reset();
    showToast('Message sent! We\'ll get back to you within 24 hours.', 'success');
  } catch (err) {
    const msg = err.message && err.message !== 'Failed to fetch'
      ? err.message
      : 'Could not send your message. Please try WhatsApp instead.';
    showToast(msg, 'error');
  } finally {
    isSubmittingContactForm = false;
    setContactSubmitLoading(false);
  }
  return false;
}

function toggleSearch() {
  const overlay = document.getElementById('searchOverlay');
  if (overlay?.classList.contains('open')) closeSearch();
  else openSearch();
}

document.addEventListener('keydown', event => {
  const searchOpen = document.getElementById('searchOverlay')?.classList.contains('open');

  const sideMenuOpen = document.getElementById('sideMenu')?.classList.contains('open');
  if (event.key === 'Escape' && sideMenuOpen) {
    closeSideMenu();
    return;
  }

  if (event.key === 'Escape' && searchOpen) {
    closeSearch();
    return;
  }

  if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
    event.preventDefault();
    openSearch();
    return;
  }

  if (event.key === '/' && !searchOpen && !isTypingTarget(event.target)) {
    event.preventDefault();
    openSearch();
  }
});

// ══════════════════════════════════════════
// HISTORY / BACK BUTTON
// ══════════════════════════════════════════
window.addEventListener('popstate', function(e) {
  const state = e.state;
  if (!state) { showPage('home', false); return; }
  if (state.type === 'product') openProduct(state.id, false);
  else if (state.type === 'shop') {
    const f = state.filter || '';
    if (f === 'women' || f === 'kids' || f === 'men') activeFilters = { group: f };
    else if (f.startsWith('occasion-')) activeFilters = { occasion: f.slice(9) };
    else activeFilters = f ? { category: f } : {};
    renderSizeFilterChips(activeFilters.category || null);
    showPage('shop', false);
  }
  else if (state.type === 'page') showPage(state.pageId, false);
});

// Hero is now a static split layout (text + product image) — no slideshow JS.

// ══════════════════════════════════════════
// SERIES CAROUSEL
// ══════════════════════════════════════════
// Homepage "Our Collections" carousel + marquee. Edit this list to change what's featured.
// `name` is only a fallback: the label shown is the series name the inventory sheet
// gives that category, so renaming a series in the sheet renames it here too.
const HOME_COLLECTIONS = [
  { name: 'Co-ord Sets',     filter: 'co-ord-sets',         img: 'assets/img/products/CS012_1.jpg', isNew: true },
  { name: 'Long Frocks',     filter: 'long-frocks',         img: 'assets/img/products/LF001_1.jpg', isNew: true },
  { name: 'Straight Cut Kurtis', filter: 'straight-cut-kurtis', img: 'assets/img/products/SC001_1.jpg' },
  { name: 'Anarkalis',       filter: 'anarkali',            img: 'assets/img/products/AK003_1.jpg' },
  { name: 'Frocks',          filter: 'frocks',              img: 'assets/img/products/F0005_1.jpg' },
  { name: 'A-Line Dresses',  filter: 'a-line',              img: 'assets/img/products/AL010_1.jpg' },
  { name: 'Fusion Tops',     filter: 'fusion-tops',         img: 'assets/img/products/ST011_1.jpg' },
  { name: "Men's Kurtas",    filter: 'men',                 img: 'assets/img/products/MK003_1.jpg', isNew: true },
  { name: 'Kids Frocks',     filter: 'kids-frocks',         img: 'assets/img/products/KF004_1.jpg', isNew: true },
  { name: 'Kids Skirt & Top', filter: 'kids-skirt-top',     img: 'assets/img/products/KST013_1.jpg' },
];

// Label for a homepage collection: the series name from the catalog, falling back to
// the curated name (used by "men", which is a group rather than a garment category).
// When two entries resolve to the same series, the category keeps them apart.
function homeCollectionLabels() {
  const names = HOME_COLLECTIONS.map(c => {
    const p = products.find(x => x.cat === c.filter && !x.isGroupHidden) ||
              products.find(x => x.cat === c.filter);
    if (p) return { series: p.series, label: p.categoryLabel, fallback: c.name };
    // A group filter such as "men": use the series name when the whole group shares one
    const inGroup = products.filter(x => x.group === c.filter);
    const one = inGroup.length && inGroup.every(x => x.series === inGroup[0].series);
    return { series: one ? inGroup[0].series : null, label: c.name, fallback: c.name };
  });
  const count = {};
  names.forEach(n => { if (n.series) count[n.series] = (count[n.series] || 0) + 1; });
  return names.map(n => !n.series ? n.fallback
    : (count[n.series] > 1 ? `${n.series} · ${n.label}` : n.series));
}

(function() {
  let SC_TOTAL = HOME_COLLECTIONS.length;
  const SC_VISIBLE = 3;

  function scBuild() {
    const track = document.getElementById('scTrack');
    if (!track) return;
    const labels = homeCollectionLabels();
    const card = (c, i, clone) => `
          <div class="sc-card${clone ? ' sc-clone' : ''}" data-href="#shop-${c.filter}" onclick="showShopWithFilter('${c.filter}')">
            <div class="sc-img-wrap"><img src="${c.img}" alt="${escapeHtml(labels[i])}" loading="lazy">${c.isNew ? '<span class="badge badge-new sc-new">New</span>' : ''}</div>
            <div class="sc-label">${escapeHtml(labels[i])}</div>
          </div>`;
    // real cards + clones of the first SC_VISIBLE for a seamless loop
    track.innerHTML = HOME_COLLECTIONS.map((c, i) => card(c, i, false)).join('') +
                      HOME_COLLECTIONS.slice(0, SC_VISIBLE).map((c, i) => card(c, i, true)).join('');
    const dots = document.getElementById('scDots');
    if (dots) dots.innerHTML = HOME_COLLECTIONS.map((_, i) =>
      `<button class="sc-dot${i === 0 ? ' active' : ''}" onclick="scGoTo(${i})" aria-label="Show collection ${i + 1}"></button>`).join('');
    const mq = document.getElementById('homeMarquee');
    if (mq) {
      const items = labels
        .map(n => `<div class="marquee-item"><span class="marquee-dot">✦</span> ${escapeHtml(n)}</div>`).join('');
      mq.innerHTML = items + items; // doubled for the seamless scroll
    }
    SC_TOTAL = HOME_COLLECTIONS.length;
  }
  let scIdx = 0;
  let scBusy = false;
  let scTimer = null;

  function scCardWidth() {
    const vp = document.getElementById('scViewport');
    return vp ? vp.offsetWidth / SC_VISIBLE : 0;
  }

  function scApply(animate) {
    const track = document.getElementById('scTrack');
    if (!track) return;
    track.style.transition = animate ? 'transform 0.55s cubic-bezier(0.4,0,0.2,1)' : 'none';
    track.style.transform = 'translateX(' + (-scIdx * scCardWidth()) + 'px)';
  }

  function scUpdateDots() {
    const dots = document.querySelectorAll('.sc-dot');
    dots.forEach((d, i) => d.classList.toggle('active', i === scIdx % SC_TOTAL));
  }

  function scStep(dir) {
    if (scBusy) return;
    scIdx += dir;
    scBusy = true;
    scApply(true);
    scUpdateDots();
  }

  function scGoTo(i) {
    if (scBusy) return;
    scIdx = i;
    scBusy = true;
    scApply(true);
    scUpdateDots();
    scReset();
  }
  window.scGoTo = scGoTo;

  function scOnTransitionEnd() {
    if (scIdx >= SC_TOTAL) {
      scIdx -= SC_TOTAL;
      scApply(false);
    } else if (scIdx < 0) {
      scIdx += SC_TOTAL;
      scApply(false);
    }
    scBusy = false;
  }

  function scReset() {
    clearInterval(scTimer);
    scTimer = setInterval(() => scStep(1), 5000);
  }

  function scInit() {
    scBuild();
    const track = document.getElementById('scTrack');
    if (!track) return;

    scApply(false);
    track.addEventListener('transitionend', scOnTransitionEnd);

    document.getElementById('scPrev').addEventListener('click', () => { scStep(-1); scReset(); });
    document.getElementById('scNext').addEventListener('click', () => { scStep(1); scReset(); });

    // Touch / swipe
    const vp = document.getElementById('scViewport');
    let tx = 0;
    vp.addEventListener('touchstart', e => { tx = e.touches[0].clientX; }, { passive: true });
    vp.addEventListener('touchend', e => {
      const dx = e.changedTouches[0].clientX - tx;
      if (Math.abs(dx) > 48) { scStep(dx < 0 ? 1 : -1); scReset(); }
    });

    // Recalculate on resize
    window.addEventListener('resize', () => scApply(false));

    scReset();
  }

  document.addEventListener('DOMContentLoaded', scInit);
})();

// ══════════════════════════════════════════
// COLLECTIONS — single source of truth, rendered into every browse surface
// (collections page, side menu, search chips, shop filter chips). Add a new
// series to SERIES_META + COLLECTION_META and it appears everywhere automatically.
// The homepage carousel + marquee are curated in HOME_COLLECTIONS.
// ══════════════════════════════════════════
// COLLECTION_META moved next to SERIES_META (product builder needs each series group)
// Non-series collections that still belong on the Collections page.
const COLLECTIONS_SPECIAL = [];
const GROUP_LABEL = { women: 'Women', kids: 'Kids', men: 'Men', family: 'Family' };

// Ordered collection list built from SERIES_META (+ specials). New series need
// only a SERIES_META entry (+ optional COLLECTION_META group/image override).
function buildCollections() {
  const prefixes = Object.keys(SERIES_META)
    .sort((a, b) => (PREFIX_ORDER[a] ?? 99) - (PREFIX_ORDER[b] ?? 99));
  const seriesColls = prefixes.map(prefix => {
    const m = SERIES_META[prefix];
    const cm = COLLECTION_META[prefix] || {};
    const group = cm.group || 'women';
    // Cover photo: curated homepage image for this category > COLLECTION_META image >
    // first piece that's actually in stock (re-rendered once inventory loads)
    const home = HOME_COLLECTIONS.find(h => h.filter === m.cat);
    const rep = products.find(p => p.prefix === prefix && !p.isGroupHidden && !isFullySoldOut(p)) ||
                products.find(p => p.prefix === prefix);
    // Series name follows the products (i.e. the sheet), not just the static meta
    const seriesName = (rep && rep.series) || m.series;
    const seriesEn = (products.find(p => p.prefix === prefix && p.seriesEn) || {}).seriesEn || null;
    const image = (home && home.img) || cm.image || (rep ? rep.image : '');
    if (!image) return null; // no products/image yet — skip rather than render a broken card
    return {
      prefix, name: seriesName, english: seriesEn, label: m.categoryLabel, group, category: m.cat,
      sub: `${GROUP_LABEL[group] || 'Women'} · ${m.categoryLabel}`,
      image,
      searchTerm: seriesName.replace(/^The\s+/, '').replace(/\s+Series$/, ''),
    };
  }).filter(Boolean);
  // Merge series that share a category (e.g. Short Frock → Ananta/Frocks) into one collection.
  const seenCat = new Set();
  const deduped = seriesColls.filter(c => {
    if (seenCat.has(c.category)) return false;
    seenCat.add(c.category);
    return true;
  });
  return [...deduped, ...COLLECTIONS_SPECIAL];
}

function renderCollectionsGrid() {
  const grid = document.getElementById('collGrid');
  if (!grid) return;
  grid.innerHTML = buildCollections().map(c => {
    const onclick = c.onclick || `showShopWithFilter('${c.category}')`;
    return `<div class="coll-card" data-group="${c.group}" onclick="${onclick}">
      <div class="coll-img-wrap"><img src="${c.image}" alt="${c.name}" loading="lazy"></div>
      <div class="coll-label">
        <div class="coll-name">${c.name}</div>
        <div class="coll-sub">${c.sub}</div>
      </div>
    </div>`;
  }).join('');
}

function renderSeriesMenu() {
  const colls = buildCollections().filter(c => c.category); // series only (specials have no category)
  const mk = c => `<button class="sm-sub-item" onclick="closeSideMenu();showShopWithFilter('${c.category}')">${c.label}</button>`;
  const w = document.getElementById('smWomenSeries');
  if (w) w.innerHTML = colls.filter(c => c.group === 'women').map(mk).join('');
  const k = document.getElementById('smKidsSeries');
  if (k) k.innerHTML = colls.filter(c => c.group === 'kids').map(mk).join('');
  const m = document.getElementById('smMenSeries');
  if (m) m.innerHTML = colls.filter(c => c.group === 'men').map(mk).join('');
}

function renderSearchChips() {
  const box = document.getElementById('seriesSearchChips');
  if (!box) return;
  // Garment types shoppers search for (opens that category) — not every brand series name
  box.innerHTML = buildCollections().filter(c => c.category).map(c =>
    `<button class="search-chip" type="button" onclick="closeSearch();showShopWithFilter('${c.category}')">${c.label}</button>`
  ).join('');
}

// Shop filter chips: garment types for the group being browsed (Women / Kids / Men);
// all groups when browsing everything or an occasion.
function renderCategoryFilterChips() {
  const box = document.getElementById('categoryFilterChips');
  if (!box) return;
  const colls = buildCollections().filter(c => c.category);
  const group = activeFilters.group || (colls.find(c => c.category === activeFilters.category) || {}).group || null;
  // Inside a shop view the chip reads "Riju Series (Straight cut kurti)" — the series
  // name plus the sheet's plain-English name. Without an English name it stays the
  // garment type, so a piece with no sheet row never shows an empty bracket.
  const shown = colls.filter(c => !group || c.group === group);
  const labels = shown.map(c => c.english ? `${c.name.replace(/^The\s+/, '')} (${c.english})` : c.label);
  // Two categories can share a series and an English name (frocks and long frocks are
  // both "Ananta / Frock"), so keep them apart by the garment type.
  const dupes = labels.filter((l, i) => labels.indexOf(l) !== i);
  box.innerHTML = shown.map((c, i) => {
    const label = dupes.includes(labels[i]) ? `${labels[i]} · ${c.label}` : labels[i];
    return `<div class="filter-chip" data-filter-type="category" data-filter-value="${c.category}" title="${escapeHtml(label)}" onclick="toggleFilter(this,'category','${c.category}')">${escapeHtml(label)}</div>`;
  }).join('');
}

function renderCollections() {
  renderCollectionsGrid();
  renderSeriesMenu();
  renderSearchChips();
  renderCategoryFilterChips();
}

// ══════════════════════════════════════════
// INIT
// ══════════════════════════════════════════
document.body.classList.add('nav-solid'); // header is always solid teal (incl. home top)
try { renderCollections(); }   catch(e) { console.error('[init] renderCollections:', e); }
try { loadCartFromStorage(); } catch(e) { console.error('[init] loadCartFromStorage:', e); }
try { localStorage.removeItem('aark_applied_coupon'); } catch(e) {}  // coupons retired (Dec 2026)
try { renderCart(); }          catch(e) { console.error('[init] renderCart:', e); }
try { setupContactForm(); }    catch(e) { console.error('[init] setupContactForm:', e); }
try { initHomeGrids(); }       catch(e) { console.error('[init] initHomeGrids:', e); }

// Load inventory from inventory.json (size availability / stock + optional price overrides)
fetch('inventory.json').then(r => r.ok ? r.json() : {}).then(data => {
  inventory = data || {};
  // Apply admin-edited price overrides: inventory[sku].price wins over the filename-encoded default
  products.forEach(p => {
    const row = inventory[p.sku];
    if (row && typeof row.price === 'number' && row.price > 0 && row.price !== p.price) {
      p.price = row.price;
      p.tags = p.tags.map(t => /^₹\d/.test(t) ? formatINR(row.price) : t);
    }
  });
  inventoryLoaded = true;
  // If product detail is open, update size availability in place (no full re-render)
  if (currentProduct) refreshSizeAvailability(currentProduct);
  initHomeGrids(); // refresh home page sold-out badges
  try { renderCollections(); } catch(e) {} // collection covers prefer in-stock pieces
  initShopGrid();  // refresh shop grid sold-out badges and size filter
}).catch(() => { inventoryLoaded = true; });

// Handle direct URL with hash — runs on DOMContentLoaded so it always fires
// even if earlier init steps errored, and runs after scInit (registered before this)
document.addEventListener('DOMContentLoaded', function initFromHash() {
  try {
    const hash = location.hash;
    if (hash.startsWith('#product-')) {
      const rawSku = hash.replace('#product-', '');
      const sku = SKU_ALIASES[rawSku] || rawSku;
      const prod = products.find(p => p.sku === sku);
      if (prod) { openProduct(prod.id, false); return; }
    }
    if (hash.startsWith('#shop-')) {
      const category = hash.replace('#shop-', '');
      showShopWithFilter(category);
      return;
    }
    if (hash && hash.length > 1) {
      const pageId = hash.replace('#', '');
      if (document.getElementById('page-' + pageId)) { showPage(pageId, false); return; }
    }
    history.replaceState({ type: 'page', pageId: 'home' }, '', location.href);
  } catch(e) {
    console.error('[initFromHash] error:', e);
  }
});
