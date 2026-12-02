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
  // Customer-facing name: curated pattern name > price-list name > series name
  const title = PRODUCT_STYLE_NAMES[sku] || CATALOG_TITLES[sku] || `${meta.series.replace(/^The /, '')} ${meta.productLabel}`;

  return {
    id: index + 1,
    sku,
    prefix,
    sequence,
    cat: meta.cat,
    categoryLabel: meta.categoryLabel,
    series: meta.series,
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
    tags: [meta.series, meta.categoryLabel, sku, ...(Number.isNaN(price) ? [] : [formatINR(price)]), ...(group === 'kids' ? ['Kids Safe'] : [])],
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
let appliedCoupon = null;     // active sale coupon code or null
let _cartUrgencyTimer = null; // interval ID for cart urgency countdown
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

const ADULT_SIZES = ['XS','S','M','L','XL','XXL'];
const KIDS_SIZES  = ['5-6yr','7-8yr','9-10yr','11-12yr','13-14yr'];
// Catalog kids sizes (sheet age bands) — KIDS_SIZES above stays for the combo builder.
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
  const priceHTML = isSoldOut
    ? `<div class="card-inquiry"><a href="${inquiryHref}" target="_blank" onclick="event.stopPropagation()">${WA_ICON}Send a WhatsApp message</a></div>`
    : `<div class="card-price">${getProductPriceLabel(p)}</div>`;

  const cartButtonHTML = cartEnabled && !isSoldOut
    ? `<button class="product-action-btn add-cart" onclick="addToCart(${p.id})" title="Add to Cart">Add to Cart</button>`
    : '';
  const productUrl = `https://aarkfusion.com/#product-${p.sku}`;
  const whatsappButtonHTML = cartEnabled
    ? `<a class="product-action-btn whatsapp" href="${buildWhatsAppHref(`Hi! I'm interested in ${p.name} (${p.sku}) priced at ${getProductPriceLabel(p)}.\n\nView it here: ${productUrl}`)}" target="_blank" title="WhatsApp">${WA_ICON}</a>`
    : `<a class="product-action-btn whatsapp" style="flex:1;" href="${buildWhatsAppHref(`Hi! I'm interested in ${p.name} (${p.sku}). Please share the price and ordering details.\n\nView it here: ${productUrl}`)}" target="_blank" title="WhatsApp">${WA_ICON} WhatsApp</a>`;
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
        <div class="search-result-name">${product.series}</div>
        <div class="search-result-meta">
          <span>${product.series}</span>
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

function getProductSearchText(product) {
  return [
    product.name,
    product.sku,
    product.series,
    product.categoryLabel,
    product.fabric,
    ...(product.tags || []),
  ].join(' ').toLowerCase();
}

function searchProducts(query) {
  const q = query.trim().toLowerCase();
  if (!q) return [];

  const tokens = getSearchTokens(q);

  return products
    .map(product => {
      const haystack = getProductSearchText(product);
      if (!tokens.every(token => haystack.includes(token))) return null;

      let score = 0;
      if (product.sku.toLowerCase() === q) score += 140;
      if (product.sku.toLowerCase().startsWith(q)) score += 90;
      if (product.name.toLowerCase().startsWith(q)) score += 70;
      if (product.name.toLowerCase().includes(q)) score += 50;
      if (product.series.toLowerCase().includes(q)) score += 40;
      if (product.categoryLabel.toLowerCase().includes(q)) score += 25;
      if ((product.tags || []).some(tag => tag.toLowerCase().includes(q))) score += 20;
      score += Math.max(0, 20 - product.sequence);

      return { product, score };
    })
    .filter(Boolean)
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
        <a class="btn btn-teal btn-lg" style="flex:1;display:inline-flex;align-items:center;justify-content:center;text-decoration:none;" href="${buildWhatsAppHref(`Hi AARK! I'd like to enquire about ${p.name} (${p.sku}). Is it available to order?\n\nView it here: https://aarkfusion.com/#product-${p.sku}`)}" target="_blank">${WA_ICON}Send a WhatsApp message</a>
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
      </div>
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
          <div class="accordion-body">Dispatched within 3–5 business days after payment is confirmed; delivery in 5–7 business days after dispatch, anywhere in India. Free shipping on orders of ₹2,999 and above.</div>
        </div>
        <div class="accordion-item">
          <div class="accordion-header" onclick="toggleAccordion(this)"><span>Return & Exchange Policy</span><span>▾</span></div>
          <div class="accordion-body">Size exchange accepted within 7 days. Item must be unworn with original tags. Defective items replaced immediately. Custom stitched items are non-returnable unless defective.</div>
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
      </div>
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
          <div class="accordion-body">Dispatched within 3–5 business days after payment is confirmed; delivery in 5–7 business days after dispatch, anywhere in India. Free shipping on orders of ₹2,999 and above.</div>
        </div>
        <div class="accordion-item">
          <div class="accordion-header" onclick="toggleAccordion(this)"><span>Return & Exchange Policy</span><span>▾</span></div>
          <div class="accordion-body">Size exchange accepted within 7 days. Item must be unworn with original tags. Defective items replaced immediately. Custom stitched items are non-returnable unless defective.</div>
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
    appliedCoupon = null;
    try { localStorage.removeItem('aark_applied_coupon'); } catch(e) {}
    if (_cartUrgencyTimer) { clearInterval(_cartUrgencyTimer); _cartUrgencyTimer = null; }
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
  const comboSubtotal = cart.filter(i => i.isCombo).reduce((s,i) => s + (Number(i.price)||0)*i.qty, 0);

  // ── Validate coupon (auto-clear if expired while cart is open) ─────────────
  let couponResult = null;
  if (appliedCoupon) {
    couponResult = validateCoupon(appliedCoupon, subtotal, comboSubtotal);
    if (!couponResult.valid) {
      appliedCoupon = null;
      try { localStorage.removeItem('aark_applied_coupon'); } catch(e) {}
      couponResult = null;
    }
  }

  const discountAmt = couponResult ? couponResult.discountAmount : 0;
  const shipping    = getCartShipping(subtotal, !!couponResult);
  const total       = subtotal - discountAmt + shipping;
  const saleState   = getSaleState();

  // ── Build HTML sections ────────────────────────────────────────────────────
  const urgencyHTML = saleState === 'live' ? `
    <div class="cart-urgency visible" id="cartUrgency">
      ⏰ Sale ends in <strong id="cartUrgencyTimer">—</strong> — apply <strong>${SALE_COUPON_CODE}</strong> before it's gone!
    </div>` : '';

  const couponHTML = couponResult ? `
    <div class="coupon-applied-badge">
      <span class="badge-check">✓</span>
      <span><strong>${SALE_COUPON_CODE}</strong> — ${couponResult.badgeText}</span>
      <button class="badge-remove" onclick="removeCoupon()">Remove</button>
    </div>` : saleState === 'none' ? '' : `
    <div class="cart-coupon">
      <input class="coupon-input" placeholder="Enter coupon code" id="couponInput"
             onkeydown="if(event.key==='Enter')applyCoupon()">
      <button class="btn btn-outline-teal btn-sm" onclick="applyCoupon()">Apply</button>
    </div>`;

  const discountRowHTML = couponResult ? `
    <div class="cart-summary-row row-discount">
      <span>Discount (${SALE_COUPON_CODE})</span>
      <span class="discount-amt">−${formatINR(discountAmt)}</span>
    </div>` : '';

  const shippingHTML = shipping === 0
    ? `<span style="color:var(--teal)">Free</span>`
    : formatINR(shipping);

  const waMsg = `Hi! I'd like to order ${cart.map(item => `${item.sku} (${item.selectedSize}, qty:${item.qty})`).join(', ')}.`;

  footer.innerHTML = `
    ${urgencyHTML}
    ${couponHTML}
    <div class="cart-summary-rows">
      <div class="cart-summary-row row-subtotal"><span>Subtotal</span><span>${formatINR(subtotal)}</span></div>
      ${discountRowHTML}
      <div class="cart-summary-row row-shipping"><span>Shipping</span><span>${shippingHTML}</span></div>
      <div class="cart-summary-row row-total"><span>Total</span><span>${formatINR(total)}</span></div>
    </div>
    <button class="btn btn-teal btn-full" style="margin-top:12px;" onclick="checkout()">Proceed to Checkout →</button>
    <a class="btn btn-whatsapp btn-full" style="margin-top:8px;" href="${buildWhatsAppHref(waMsg)}" target="_blank">${WA_ICON} Order via WhatsApp</a>`;

  document.getElementById('cartBadge').textContent = cart.reduce((s, c) => s + c.qty, 0);

  // ── Urgency countdown (clear old timer first) ──────────────────────────────
  if (_cartUrgencyTimer) { clearInterval(_cartUrgencyTimer); _cartUrgencyTimer = null; }
  if (saleState === 'live') {
    _cartUrgencyTimer = startCountdown(
      SALE_END,
      function(t) { const el = document.getElementById('cartUrgencyTimer'); if (el) el.textContent = t.display; },
      function()  { clearInterval(_cartUrgencyTimer); _cartUrgencyTimer = null;
                    const nudge = document.getElementById('cartUrgency');
                    if (nudge) nudge.classList.remove('visible'); }
    );
  }
}

function saveCart() {
  try {
    const toSave = cart.map(item => ({
      id: item.id, name: item.name, sku: item.sku, price: item.price,
      qty: item.qty, selectedSize: item.selectedSize, fabric: item.fabric,
      image: item.image, series: item.series, isCombo: item.isCombo || false,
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
  if (delta > 0 && inventoryLoaded && !item.isCombo) {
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
function applyCoupon() {
  const input = document.getElementById('couponInput');
  if (!input) return;
  const code = input.value.trim();
  if (!code) { showToast('Enter a coupon code', 'info'); return; }
  const subtotal = cart.reduce((sum, item) => sum + (Number(item.price) || 0) * item.qty, 0);
  const comboSubtotal = cart.filter(i => i.isCombo).reduce((s,i) => s + (Number(i.price)||0)*i.qty, 0);
  const result   = validateCoupon(code, subtotal, comboSubtotal);
  if (result.valid) {
    appliedCoupon = code.toUpperCase();
    try { localStorage.setItem('aark_applied_coupon', appliedCoupon); } catch(e) {}
    renderCart();
    showToast(result.message, 'success');
  } else {
    showToast(result.message, 'error');
  }
}
function removeCoupon() {
  appliedCoupon = null;
  try { localStorage.removeItem('aark_applied_coupon'); } catch(e) {}
  renderCart();
  showToast('Coupon removed', 'info');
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
const HOME_COLLECTIONS = [
  { name: 'The Co-ord Set Series', filter: 'co-ord-sets',        img: 'assets/img/products/CS012_1.jpg', isNew: true },
  { name: 'The Long Frock Series', filter: 'long-frocks',        img: 'assets/img/products/LF001_1.jpg', isNew: true },
  { name: 'The Riju Series',       filter: 'straight-cut-kurtis', img: 'assets/img/products/SC001_1.jpg' },
  { name: 'The Anarkali Series',   filter: 'anarkali',           img: 'assets/img/products/AK003_1.jpg' },
  { name: 'The Ananta Series',     filter: 'frocks',             img: 'assets/img/products/F0005_1.jpg' },
  { name: 'The A-Line Series',     filter: 'a-line',             img: 'assets/img/products/AL010_1.jpg' },
  { name: 'The Alpa Series',       filter: 'fusion-tops',        img: 'assets/img/products/ST011_1.jpg' },
  { name: "Men's Kurtas",          filter: 'men',                img: 'assets/img/products/MK003_1.jpg', isNew: true },
  { name: 'Kids Frocks',           filter: 'kids-frocks',        img: 'assets/img/products/KF004_1.jpg', isNew: true },
  { name: 'The Aira Series',       filter: 'kids-skirt-top',     img: 'assets/img/products/KST013_1.jpg' },
];

(function() {
  let SC_TOTAL = HOME_COLLECTIONS.length;
  const SC_VISIBLE = 3;

  function scBuild() {
    const track = document.getElementById('scTrack');
    if (!track) return;
    const card = (c, clone) => `
          <div class="sc-card${clone ? ' sc-clone' : ''}" data-href="#shop-${c.filter}" onclick="showShopWithFilter('${c.filter}')">
            <div class="sc-img-wrap"><img src="${c.img}" alt="${escapeHtml(c.name)}" loading="lazy">${c.isNew ? '<span class="badge badge-new sc-new">New</span>' : ''}</div>
            <div class="sc-label">${escapeHtml(c.name)}</div>
          </div>`;
    // real cards + clones of the first SC_VISIBLE for a seamless loop
    track.innerHTML = HOME_COLLECTIONS.map(c => card(c, false)).join('') +
                      HOME_COLLECTIONS.slice(0, SC_VISIBLE).map(c => card(c, true)).join('');
    const dots = document.getElementById('scDots');
    if (dots) dots.innerHTML = HOME_COLLECTIONS.map((_, i) =>
      `<button class="sc-dot${i === 0 ? ' active' : ''}" onclick="scGoTo(${i})" aria-label="Show collection ${i + 1}"></button>`).join('');
    const mq = document.getElementById('homeMarquee');
    if (mq) {
      const items = [...HOME_COLLECTIONS.map(c => c.name), 'The Mom & Kids Collection']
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
    const image = (home && home.img) || cm.image || (rep ? rep.image : '');
    if (!image) return null; // no products/image yet — skip rather than render a broken card
    return {
      prefix, name: m.series, label: m.categoryLabel, group, category: m.cat,
      sub: `${GROUP_LABEL[group] || 'Women'} · ${m.categoryLabel}`,
      image,
      searchTerm: m.series.replace(/^The\s+/, '').replace(/\s+Series$/, ''),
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
  box.innerHTML = colls.filter(c => !group || c.group === group).map(c =>
    `<div class="filter-chip" data-filter-type="category" data-filter-value="${c.category}" title="${escapeHtml(c.name)}" onclick="toggleFilter(this,'category','${c.category}')">${c.label}</div>`
  ).join('');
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
try { const _sc = localStorage.getItem('aark_applied_coupon'); if (_sc) appliedCoupon = _sc; } catch(e) {}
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

/* ── MOTHER'S DAY COMBO BUILDER (accordion) ─────────── */
const MDC_BASE = 'assets/img/combo/';
const MDC_PATTERNS = [
  {
    id: 'lotus-vine', sku: 'MDC-001', name: 'Lotus Vine', fabric: 'Kalamkari Cotton',
    cardImg: 'assets/img/combo/1/swatch_1_1.png',
    colors: [
      { id: 'lv-black-gold', name: 'Black & Gold', swatch: 'assets/img/combo/1/swatch_1_1.png',  momImg: 'assets/img/combo/1/mom_kurta_1_1.jpeg', momFrockImg: 'assets/img/combo/1/mom_frock_1_1.jpeg', girlImg: 'assets/img/combo/1/girl_frock_1_1.jpeg', girlSkirtImg: 'assets/img/combo/1/girl_skirt_1_1.png', boyImg: 'assets/img/combo/1/boy_1_1.jpeg' },
      { id: 'lv-cream-teal', name: 'Cream & Teal', swatch: 'assets/img/combo/1/swatch_1_2.jpeg', momImg: 'assets/img/combo/1/mom_kurta_1_2.jpeg', momFrockImg: 'assets/img/combo/1/mom_frock_1_2.jpeg', girlImg: 'assets/img/combo/1/girl_frock_1_2.jpeg', girlSkirtImg: 'assets/img/combo/1/girl_skirt_1_2.png', boyImg: 'assets/img/combo/1/boy_1_2.jpeg' }
    ]
  },
  {
    id: 'kalamkari-peacock', sku: 'MDC-002', name: 'Kalamkari Peacock', fabric: 'Kalamkari Cotton',
    cardImg: 'assets/img/combo/2/swatch_2_1.jpeg',
    colors: [
      { id: 'kp-black',  name: 'Black',  swatch: 'assets/img/combo/2/swatch_2_1.jpeg', momImg: 'assets/img/combo/2/mom_kurta_2_1.jpeg', momFrockImg: 'assets/img/combo/2/mom_frock_2_1.jpeg', girlImg: 'assets/img/combo/2/girl_frock_2_1.jpeg', girlSkirtImg: 'assets/img/combo/2/girl_skirt_2_1.png', boyImg: 'assets/img/combo/2/boy_2_1.jpeg' },
      { id: 'kp-red',    name: 'Red',    swatch: 'assets/img/combo/2/swatch_2_2.jpeg', momImg: 'assets/img/combo/2/mom_kurta_2_2.jpeg', momFrockImg: 'assets/img/combo/2/mom_frock_2_2.jpeg', girlImg: 'assets/img/combo/2/girl_frock_2_2.jpeg', girlSkirtImg: 'assets/img/combo/2/girl_skirt_2_2.png', boyImg: 'assets/img/combo/2/boy_2_2.jpeg' },
      { id: 'kp-purple', name: 'Purple', swatch: 'assets/img/combo/2/swatch_2_3.jpeg', momImg: 'assets/img/combo/2/mom_kurta_2_3.jpeg', momFrockImg: 'assets/img/combo/2/mom_frock_2_3.jpeg', girlImg: 'assets/img/combo/2/girl_frock_2_3.jpeg', girlSkirtImg: 'assets/img/combo/2/girl_skirt_2_3.png', boyImg: 'assets/img/combo/2/boy_2_3.jpeg' },
      { id: 'kp-blue',   name: 'Blue',   swatch: 'assets/img/combo/2/swatch_2_4.jpeg', momImg: 'assets/img/combo/2/mom_kurta_2_4.jpeg', momFrockImg: 'assets/img/combo/2/mom_frock_2_4.jpeg', girlImg: 'assets/img/combo/2/girl_frock_2_4.jpeg', girlSkirtImg: 'assets/img/combo/2/girl_skirt_2_4.png', boyImg: 'assets/img/combo/2/boy_2_4.jpeg' }
    ]
  },
  {
    id: 'hanging-lotus', sku: 'MDC-003', name: 'Hanging Lotus', fabric: 'Kalamkari Cotton',
    cardImg: 'assets/img/combo/3/swatch3_1.jpeg',
    colors: [
      { id: 'hl-cream',  name: 'Cream',  swatch: 'assets/img/combo/3/swatch3_1.jpeg', momImg: 'assets/img/combo/3/mom_kurta_3_1.jpeg', momFrockImg: 'assets/img/combo/3/mom_frock_3_1.jpeg', girlImg: 'assets/img/combo/3/girl_frock_3_1.jpeg', girlSkirtImg: 'assets/img/combo/3/girl_skirt_3_1.png', boyImg: 'assets/img/combo/3/boy_3_1.jpeg' },
      { id: 'hl-maroon', name: 'Maroon', swatch: 'assets/img/combo/3/swatch3_2.jpeg', momImg: 'assets/img/combo/3/mom_kurta_3_2.jpeg', momFrockImg: 'assets/img/combo/3/mom_frock_3_2.jpeg', girlImg: 'assets/img/combo/3/girl_frock_3_2.jpeg', girlSkirtImg: 'assets/img/combo/3/girl_skirt_3_2.png', boyImg: 'assets/img/combo/3/boy_3_2.jpeg' },
      { id: 'hl-navy',   name: 'Navy',   swatch: 'assets/img/combo/3/swatch3_3.jpeg', momImg: 'assets/img/combo/3/mom_kurta_3_3.jpeg', momFrockImg: 'assets/img/combo/3/mom_frock_3_3.jpeg', girlImg: 'assets/img/combo/3/girl_frock_3_3.jpeg', girlSkirtImg: 'assets/img/combo/3/girl_skirt_3_3.png', boyImg: 'assets/img/combo/3/boy_3_3.jpeg' }
    ]
  },
  {
    id: 'golden-bloom', sku: 'MDC-004', name: 'Golden Bloom', fabric: 'Kalamkari Silk',
    cardImg: 'assets/img/combo/4/swatch_4_1.jpeg',
    colors: [
      { id: 'gb-royal-blue', name: 'Royal Blue', swatch: 'assets/img/combo/4/swatch_4_1.jpeg', momImg: 'assets/img/combo/4/mom_kurtha_4_1.JPG', momFrockImg: 'assets/img/combo/4/mom_frock_4_1.jpg', girlImg: 'assets/img/combo/4/girl_frock_4_1.JPG', girlSkirtImg: 'assets/img/combo/4/girl_skirt_4_1.png', boyImg: 'assets/img/combo/4/boy_4_1.JPG' },
      { id: 'gb-plum',       name: 'Plum',       swatch: 'assets/img/combo/4/swatch_4_2.jpeg', momImg: 'assets/img/combo/4/mom_kurtha_4_2.png', momFrockImg: 'assets/img/combo/4/mom_frock_4_2.png', girlImg: 'assets/img/combo/4/girl_frock_4_2.png', girlSkirtImg: 'assets/img/combo/4/girl_skirt_4_2.png', boyImg: 'assets/img/combo/4/boy_4_2.png' }
    ]
  }
];
function isLargeKidSize(sz) { return sz === '7-8yr' || sz === '9-10yr' || sz === '11-12yr' || sz === '13-14yr'; }
function mdcGetPrice(fabric, person, style, size) {
  var silk = fabric === 'Kalamkari Silk';
  if (person === 'mom') return style === 'frock' ? (silk ? 1460 : 1250) : (silk ? 1050 : 950);
  if (person === 'girl') {
    if (style === 'simple-frock') { var lgF = isLargeKidSize(size); return silk ? (lgF ? 900 : 780) : (lgF ? 900 : 700); }
    if (style === 'skirt-top') { var lg = isLargeKidSize(size); return silk ? (lg ? 1450 : 1150) : (lg ? 1250 : 950); }
  }
  if (person === 'boy') return silk ? (isLargeKidSize(size) ? 950 : 750) : (isLargeKidSize(size) ? 750 : 700);
  return 0;
}
function fmtRs(n) { return n >= 1000 ? '₹' + Math.floor(n/1000) + ',' + ('00'+(n%1000)).slice(-3) : '₹' + n; }
const MOM_SIZES  = ['XS', 'S', 'M', 'L', 'XL', 'XXL'];
/* KIDS_SIZES already defined above */
const MDC_STYLE_CODE = { mom: { kurta: 'SC', frock: 'F' }, girl: { 'simple-frock': 'GF', 'skirt-top': 'GS' }, boy: 'BK' };
function mdcStyleCode(person, style) {
  if (person === 'boy') return 'BK';
  return (MDC_STYLE_CODE[person] || {})[style] || style;
}

let mdcAccState = {};
MDC_PATTERNS.forEach(function(p) { mdcAccState[p.id] = mdcFreshState(); });
let mdcOpenId = null;

function mdcFreshState() {
  return {
    momSelected: false,
    girlCount: 0,
    boyCount: 0,
    mom:   { colorIdx: null, style: null, size: null },
    girls: [],
    boys:  [],
    step: 'who'
  };
}

function openComboPage() {
  MDC_PATTERNS.forEach(function(p) { mdcAccState[p.id] = mdcFreshState(); });
  mdcOpenId = null;
  showPage('mothers-day-combo');
  mdcRenderAll();
}

/* ── MDC ACCORDION HELPERS ──────────────────────────── */
const MDC_SVG_CHK   = '<svg width="12" height="12" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M4 10l4 4 8-8"/></svg>';
const MDC_SVG_CHEV  = '<svg width="14" height="14" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M5 8l5 5 5-5"/></svg>';
const MDC_SVG_KURTA = '<svg viewBox="0 0 56 80" width="42" height="60" fill="none"><circle cx="28" cy="9" r="7" fill="#008080" opacity=".25"/><path d="M20 18Q16 24 14 30L14 68Q14 70 16 70L40 70Q42 70 42 68L42 30Q40 24 36 18Z" fill="#008080" opacity=".25"/><path d="M24 18L28 24L32 18" stroke="#008080" stroke-width="1.5"/></svg>';
const MDC_SVG_FROCK = '<svg viewBox="0 0 56 80" width="42" height="60" fill="none"><circle cx="28" cy="9" r="7" fill="#008080" opacity=".25"/><path d="M20 18Q16 24 15 30L15 44L41 44L41 30Q40 24 36 18Z" fill="#008080" opacity=".3"/><path d="M15 44L6 72Q6 74 8 74L48 74Q50 74 50 72L41 44Z" fill="#008080" opacity=".18"/></svg>';
const MDC_SVG_SFROK = '<svg viewBox="0 0 56 80" width="42" height="60" fill="none"><circle cx="28" cy="9" r="6" fill="#008080" opacity=".25"/><path d="M22 16L10 72Q10 74 12 74L44 74Q46 74 46 72L34 16Z" fill="#008080" opacity=".22"/><path d="M24 16Q28 21 32 16" stroke="#008080" stroke-width="1.4"/></svg>';
const MDC_SVG_SKIRT = '<svg viewBox="0 0 56 80" width="42" height="60" fill="none"><circle cx="28" cy="9" r="6" fill="#008080" opacity=".25"/><rect x="19" y="16" width="18" height="19" rx="3" fill="#008080" opacity=".3"/><rect x="18" y="35" width="20" height="4" rx="2" fill="#FFD700" opacity=".7"/><path d="M18 39L9 72Q9 74 11 74L45 74Q47 74 47 72L38 39Z" fill="#008080" opacity=".18"/></svg>';

function mdcPersonDone(pr, needsStyle) {
  if (!pr || pr.colorIdx === null || pr.size === null) return false;
  if (needsStyle && !pr.style) return false;
  return true;
}
function mdcMissingText(pid) {
  var st = mdcAccState[pid];
  if (!st.momSelected && st.girlCount === 0 && st.boyCount === 0) return 'Step 1: select who this set is for';
  var missing = [];
  function chk(pr, label, needsStyle) {
    var parts = [];
    if (pr.colorIdx === null) parts.push('color');
    else {
      if (needsStyle && !pr.style) parts.push('style');
      if (!pr.size) parts.push('size');
    }
    if (parts.length) missing.push(label + ': ' + parts.join(' & '));
  }
  if (st.momSelected) chk(st.mom, 'Mom', true);
  st.girls.forEach(function(g, i) { chk(g, st.girlCount === 1 ? 'Girl' : 'Girl '+(i+1), true); });
  st.boys.forEach(function(b, i) { chk(b, st.boyCount === 1 ? 'Boy' : 'Boy '+(i+1), false); });
  return missing.join(' · ');
}
function mdcStepDone(pid, s) {
  var st = mdcAccState[pid];
  if (s === 'who') return st.momSelected || st.girlCount > 0 || st.boyCount > 0;
  if (s === 'configure') {
    if (!mdcStepDone(pid, 'who')) return false;
    if (st.momSelected && !mdcPersonDone(st.mom, true)) return false;
    for (var i = 0; i < st.girls.length; i++) if (!mdcPersonDone(st.girls[i], true)) return false;
    for (var j = 0; j < st.boys.length; j++) if (!mdcPersonDone(st.boys[j], false)) return false;
    return true;
  }
  return false;
}
function mdcCanEnter(pid, s) {
  if (s === 'who')       return true;
  if (s === 'configure') return mdcStepDone(pid, 'who');
  if (s === 'summary')   return mdcStepDone(pid, 'configure');
  return false;
}
function mdcStepCls(pid, s) {
  var active = mdcOpenId === pid && mdcAccState[pid].step === s;
  var done   = mdcStepDone(pid, s);
  if (active)                                            return 's-active';
  if (done)                                              return 's-done';
  if (s !== 'summary' && !mdcCanEnter(pid, s) && !done) return 's-locked';
  return '';
}
function mdcFirstIncomplete(pid) {
  if (!mdcStepDone(pid, 'who'))       return 'who';
  if (!mdcStepDone(pid, 'configure')) return 'configure';
  return 'summary';
}
function mdcChipWho(pid) {
  var st = mdcAccState[pid]; var parts = [];
  if (st.momSelected) parts.push('Mom');
  if (st.girlCount === 1) parts.push('1 Girl');
  else if (st.girlCount > 1) parts.push(st.girlCount + ' Girls');
  if (st.boyCount === 1) parts.push('1 Boy');
  else if (st.boyCount > 1) parts.push(st.boyCount + ' Boys');
  return parts.join(', ');
}
function mdcChipCfg(pid) {
  var st = mdcAccState[pid]; var pat = MDC_PATTERNS.find(function(x){return x.id===pid;}); var parts = [];
  if (st.momSelected && st.mom.colorIdx !== null) parts.push('Mom: '+pat.colors[st.mom.colorIdx].name);
  if (st.girls.length > 0 && st.girls[0].colorIdx !== null) parts.push('Girl: '+pat.colors[st.girls[0].colorIdx].name);
  if (st.boys.length > 0 && st.boys[0].colorIdx !== null) parts.push('Boy: '+pat.colors[st.boys[0].colorIdx].name);
  return parts.join(' · ');
}
function mdcHdrPreview(pid) {
  var st = mdcAccState[pid];
  if (!st.momSelected && st.girlCount === 0 && st.boyCount === 0) return '';
  var pat = MDC_PATTERNS.find(function(x){return x.id===pid;}); var parts = [];
  if (st.momSelected) parts.push('Mom: '+(st.mom.colorIdx !== null ? pat.colors[st.mom.colorIdx].name : '–'));
  st.girls.forEach(function(g, i) { parts.push((st.girlCount===1?'Girl':'Girl '+(i+1))+': '+(g.colorIdx !== null ? pat.colors[g.colorIdx].name : '–')); });
  st.boys.forEach(function(b, i) { parts.push((st.boyCount===1?'Boy':'Boy '+(i+1))+': '+(b.colorIdx !== null ? pat.colors[b.colorIdx].name : '–')); });
  return parts.join(' · ');
}

function mdcColorRow(pid, person, colors, kidIdx) {
  var pr = person === 'mom' ? mdcAccState[pid].mom :
           person === 'girl' ? mdcAccState[pid].girls[kidIdx] :
           mdcAccState[pid].boys[kidIdx];
  var kidArg = (kidIdx !== null && kidIdx !== undefined) ? ','+kidIdx : '';
  return '<div class="mdc-cr">' + colors.map(function(c,i) {
    return '<div class="mdc-ci'+(pr.colorIdx===i?' sel':'')+'" onclick="mdcSetColor(\''+pid+'\',\''+person+'\','+i+kidArg+')">' +
      '<div class="mdc-cs" style="background-image:url(\''+c.swatch+'\');background-size:cover;background-position:center;"></div>' +
      '<span class="mdc-cl">'+c.name+'</span></div>';
  }).join('') + '</div>';
}

function mdcPersonPanel(pid, person, pat, kidIdx) {
  var st = mdcAccState[pid];
  var pr = person === 'mom' ? st.mom :
           person === 'girl' ? st.girls[kidIdx] :
           st.boys[kidIdx];
  var icons  = {mom:'👩',girl:'👧',boy:'👦'};
  var girlMulti = st.girlCount > 1; var boyMulti = st.boyCount > 1;
  var label = person === 'mom' ? 'Mom' :
              person === 'girl' ? (girlMulti ? 'Girl '+(kidIdx+1) : 'Girl') :
              (boyMulti ? 'Boy '+(kidIdx+1) : 'Boy');
  var kidArg = (kidIdx !== null && kidIdx !== undefined) ? ','+kidIdx : '';
  var colorName = pr.colorIdx !== null ? pat.colors[pr.colorIdx].name : '';
  var body = '<div class="mdc-sub-lbl">Color</div>' + mdcColorRow(pid, person, pat.colors, kidIdx);
  if (pr.colorIdx !== null) {
    var _defC = pat.colors[pr.colorIdx];
    var _styleImg = 'width:100%;aspect-ratio:2/3;object-fit:cover;object-position:top;border-radius:5px;margin-bottom:6px;display:block;';
    if (person === 'mom') {
      var _kPrice = fmtRs(mdcGetPrice(pat.fabric,'mom','kurta',null));
      var _fPrice = fmtRs(mdcGetPrice(pat.fabric,'mom','frock',null));
      body += '<div class="mdc-sub-lbl" style="margin-top:12px">Style</div><div class="mdc-sr">' +
        '<div class="mdc-sc'+(pr.style==='kurta'?' sel':'')+'" onclick="mdcSetStyle(\''+pid+'\',\'mom\',\'kurta\')"><img src="'+_defC.momImg+'" style="'+_styleImg+'" loading="lazy"><div class="mdc-sn">Kurta</div><div class="mdc-sd">Long tunic, straight cut</div><div class="mdc-sp">'+_kPrice+'</div></div>' +
        '<div class="mdc-sc'+(pr.style==='frock'?' sel':'')+'" onclick="mdcSetStyle(\''+pid+'\',\'mom\',\'frock\')"><img src="'+_defC.momFrockImg+'" style="'+_styleImg+'" loading="lazy"><div class="mdc-sn">Frock</div><div class="mdc-sd">Flared dress silhouette</div><div class="mdc-sp">'+_fPrice+'</div></div></div>';
      if (pr.style !== null) {
        body += '<div class="mdc-sub-lbl" style="margin-top:12px">Size</div><div class="mdc-szr">' +
          MOM_SIZES.map(function(sz){ return '<div class="mdc-szp'+(pr.size===sz?' sel':'')+'" onclick="mdcSetSize(\''+pid+'\',\'mom\',\''+sz+'\')">'+sz+'</div>'; }).join('') + '</div>';
      }
    } else if (person === 'girl') {
      var _sfRange = fmtRs(mdcGetPrice(pat.fabric,'girl','simple-frock','6-7yr'))+'–'+fmtRs(mdcGetPrice(pat.fabric,'girl','simple-frock','8-9yr'));
      var _stRange = fmtRs(mdcGetPrice(pat.fabric,'girl','skirt-top','6-7yr'))+'–'+fmtRs(mdcGetPrice(pat.fabric,'girl','skirt-top','8-9yr'));
      body += '<div class="mdc-sub-lbl" style="margin-top:12px">Style</div><div class="mdc-sr">' +
        '<div class="mdc-sc'+(pr.style==='simple-frock'?' sel':'')+'" onclick="mdcSetStyle(\''+pid+'\',\'girl\',\'simple-frock\''+kidArg+')"><img src="'+_defC.girlImg+'" style="'+_styleImg+'" loading="lazy"><div class="mdc-sn">Simple Frock</div><div class="mdc-sd">Classic flared dress</div><div class="mdc-sp">'+_sfRange+'</div></div>' +
        '<div class="mdc-sc'+(pr.style==='skirt-top'?' sel':'')+'" onclick="mdcSetStyle(\''+pid+'\',\'girl\',\'skirt-top\''+kidArg+')"><img src="'+_defC.girlSkirtImg+'" style="'+_styleImg+'" loading="lazy"><div class="mdc-sn">Skirt &amp; Top</div><div class="mdc-sd">Two-piece set</div><div class="mdc-sp">'+_stRange+'</div></div></div>';
      if (pr.style !== null) {
        body += '<div class="mdc-sub-lbl" style="margin-top:12px">Size</div><div class="mdc-szr">' +
          KIDS_SIZES.map(function(sz){
            return '<div class="mdc-szp'+(pr.size===sz?' sel':'')+'" onclick="mdcSetSize(\''+pid+'\',\'girl\',\''+sz+'\''+kidArg+')">'+sz+' · '+fmtRs(mdcGetPrice(pat.fabric,'girl',pr.style,sz))+'</div>';
          }).join('') + '</div>';
      }
    } else {
      var _boyRange = fmtRs(mdcGetPrice(pat.fabric,'boy',null,'6-7yr'))+'–'+fmtRs(mdcGetPrice(pat.fabric,'boy',null,'8-9yr'));
      body += '<div class="mdc-boy" style="margin-top:12px">'+MDC_SVG_CHK+' 3/4 Kurta — auto selected <span style="color:var(--teal);font-weight:600;margin-left:6px;">'+_boyRange+'</span></div>' +
        '<img src="'+_defC.boyImg+'" style="width:100%;max-width:150px;aspect-ratio:2/3;object-fit:cover;object-position:top;border-radius:8px;margin:10px auto 0;display:block;" loading="lazy">';
      body += '<div class="mdc-sub-lbl" style="margin-top:12px">Size</div><div class="mdc-szr">' +
        KIDS_SIZES.map(function(sz){ return '<div class="mdc-szp'+(pr.size===sz?' sel':'')+'" onclick="mdcSetSize(\''+pid+'\',\'boy\',\''+sz+'\''+kidArg+')">'+sz+' · '+fmtRs(mdcGetPrice(pat.fabric,'boy',null,sz))+'</div>'; }).join('') + '</div>';
    }
  }
  return '<div class="mdc-pp"><div class="mdc-pp-hd"><span>'+icons[person]+'</span><span>'+label+'</span>'+(colorName?'<span class="mdc-pp-chip">'+colorName+'</span>':'')+'</div><div class="mdc-pp-body">'+body+'</div></div>';
}

function mdcRenderWho(pid) {
  var st = mdcAccState[pid]; var cls = mdcStepCls(pid,'who'); var done = mdcStepDone(pid,'who');
  var momPill = '<div class="mdc-who-pill'+(st.momSelected?' sel':'')+'" onclick="mdcToggleMom(\''+pid+'\')">👩 Mom</div>';
  var girlRow = '<div class="mdc-who-cnt-row"><span class="mdc-who-cnt-lbl">👧 Girls</span><div class="mdc-who-cnt-ctrl">' +
    '<button class="mdc-cnt-btn" onclick="mdcSetKidCount(\''+pid+'\',\'girl\',-1)"'+(st.girlCount===0?' disabled':'')+'>−</button>' +
    '<span class="mdc-cnt-num">'+st.girlCount+'</span>' +
    '<button class="mdc-cnt-btn" onclick="mdcSetKidCount(\''+pid+'\',\'girl\',1)"'+(st.girlCount>=4?' disabled':'')+'>+</button>' +
    '</div></div>';
  var boyRow = '<div class="mdc-who-cnt-row"><span class="mdc-who-cnt-lbl">👦 Boys</span><div class="mdc-who-cnt-ctrl">' +
    '<button class="mdc-cnt-btn" onclick="mdcSetKidCount(\''+pid+'\',\'boy\',-1)"'+(st.boyCount===0?' disabled':'')+'>−</button>' +
    '<span class="mdc-cnt-num">'+st.boyCount+'</span>' +
    '<button class="mdc-cnt-btn" onclick="mdcSetKidCount(\''+pid+'\',\'boy\',1)"'+(st.boyCount>=4?' disabled':'')+'>+</button>' +
    '</div></div>';
  var contBtn = done
    ? '<button class="btn btn-teal mdc-next-btn" onclick="mdcAdvance(\''+pid+'\',\'who\')">Continue →</button>'
    : '<div class="mdc-tip-wrap" data-tip="Select at least one family member to continue"><button class="btn btn-teal mdc-next-btn" disabled style="pointer-events:none;width:100%;margin-top:0;">Continue →</button></div>';
  return '<div class="mdc-step '+cls+'" id="sb-'+pid+'-who"><div class="mdc-step-hd" onclick="mdcEditStep(\''+pid+'\',\'who\')">' +
    '<div class="mdc-step-num">'+(done?MDC_SVG_CHK:'1')+'</div><span class="mdc-step-ttl">Build your family set</span>' +
    (done?'<span class="mdc-step-chip">'+mdcChipWho(pid)+'</span><span class="mdc-step-edit">Edit</span>':'') +
    '</div><div class="mdc-step-bd"><div class="mdc-step-bd-in"><div class="mdc-who-row">'+momPill+'</div>' +
    girlRow + boyRow + contBtn +
    '</div></div></div>';
}
function mdcRenderCfg(pid) {
  var st = mdcAccState[pid]; var cls = mdcStepCls(pid,'configure'); var done = mdcStepDone(pid,'configure');
  var pat = MDC_PATTERNS.find(function(x){return x.id===pid;});
  var panels = '';
  if (st.momSelected) panels += mdcPersonPanel(pid,'mom',pat,null);
  st.girls.forEach(function(_,i){ panels += mdcPersonPanel(pid,'girl',pat,i); });
  st.boys.forEach(function(_,i){ panels += mdcPersonPanel(pid,'boy',pat,i); });
  if (!panels) panels = '<p style="font-size:0.82rem;color:var(--text-muted);padding:4px 0 6px">Select who this is for in step 1.</p>';
  var cfgMissingAttr = !done ? mdcMissingText(pid).replace(/&/g,'&amp;').replace(/"/g,'&quot;') : '';
  var contBtn = done
    ? '<button class="btn btn-teal mdc-next-btn" onclick="mdcAdvance(\''+pid+'\',\'configure\')">Continue →</button>'
    : '<div class="mdc-tip-wrap" data-tip="Missing: '+cfgMissingAttr+'"><button class="btn btn-teal mdc-next-btn" disabled style="pointer-events:none;width:100%;margin-top:0;">Continue →</button></div>';
  return '<div class="mdc-step '+cls+'" id="sb-'+pid+'-configure"><div class="mdc-step-hd" onclick="mdcEditStep(\''+pid+'\',\'configure\')">' +
    '<div class="mdc-step-num">'+(done?MDC_SVG_CHK:'2')+'</div><span class="mdc-step-ttl">Color, style &amp; size</span>' +
    (done?'<span class="mdc-step-chip">'+mdcChipCfg(pid)+'</span><span class="mdc-step-edit">Edit</span>':'') +
    '</div><div class="mdc-step-bd"><div class="mdc-step-bd-in">'+panels +
    contBtn +
    '</div></div></div>';
}
function mdcRenderSum(pid) {
  var st = mdcAccState[pid]; var cls = mdcStepCls(pid,'summary');
  var active = mdcOpenId === pid && st.step === 'summary';
  var pat = MDC_PATTERNS.find(function(x){return x.id===pid;});
  var body = '';
  if (active) {
    var missing = mdcMissingText(pid);
    var canAdd = !missing;
    if (canAdd) {
      var total = 0; var rows = '';
      var waLines = ["Hi AARK! I'd like to order the Mother's Day Combo:",'Pattern: '+pat.name+' ('+pat.sku+')'];
      function addRow(pr, pLabel, personImg, styleLabel, styleCode, price) {
        total += price;
        rows += '<div class="mdc-sum-row"><div class="mdc-sum-sw" style="background-image:url(\''+personImg+'\');background-size:cover;background-position:top center;"></div>' +
          '<div class="mdc-sum-info"><div class="mdc-sum-who">'+pLabel+'</div><div class="mdc-sum-detail">'+styleLabel+' · '+pr.size+' · '+pat.colors[pr.colorIdx].name+'</div></div>' +
          '<div class="mdc-sum-price">₹'+price+'</div></div>';
        waLines.push(pLabel+' ['+styleCode+']: '+pat.colors[pr.colorIdx].name+', Size '+pr.size+' — ₹'+price);
      }
      if (st.momSelected) {
        var mpr = st.mom; var mc = pat.colors[mpr.colorIdx];
        addRow(mpr, 'Mom', mpr.style==='frock'?mc.momFrockImg:mc.momImg, mpr.style==='kurta'?'Kurta':'Frock', mdcStyleCode('mom',mpr.style), mdcGetPrice(pat.fabric,'mom',mpr.style,mpr.size));
      }
      st.girls.forEach(function(gpr, i) {
        var gc = pat.colors[gpr.colorIdx]; var gl = st.girlCount===1?'Girl':'Girl '+(i+1);
        addRow(gpr, gl, gpr.style==='skirt-top'?gc.girlSkirtImg:gc.girlImg, gpr.style==='simple-frock'?'Simple Frock':'Skirt & Top', mdcStyleCode('girl',gpr.style), mdcGetPrice(pat.fabric,'girl',gpr.style,gpr.size));
      });
      st.boys.forEach(function(bpr, i) {
        var bc = pat.colors[bpr.colorIdx]; var bl = st.boyCount===1?'Boy':'Boy '+(i+1);
        addRow(bpr, bl, bc.boyImg, '3/4 Kurta', 'BK', mdcGetPrice(pat.fabric,'boy',null,bpr.size));
      });
      waLines.push('Total: ₹'+total);
      var waHref = buildWhatsAppHref(waLines.join('\n'));
      body = '<div class="mdc-sum-box">'+rows+'<div class="mdc-sum-total"><span>Total</span><span class="mdc-sum-total-val">₹'+total+'</span></div></div>' +
        '<button class="btn btn-teal mdc-next-btn" onclick="mdcAddToCartForPat(\''+pid+'\')">Add to Cart →</button>' +
        '<a href="'+waHref+'" target="_blank" style="text-decoration:none;"><button class="btn btn-whatsapp mdc-gap-sm">'+WA_ICON+' Order via WhatsApp</button></a>' +
        '<button class="btn-mdc-ol mdc-gap-sm" onclick="mdcResetPat(\''+pid+'\')">Start over</button>';
    } else {
      var missingAttr = missing.replace(/&/g,'&amp;').replace(/"/g,'&quot;');
      body = '<p style="font-size:0.82rem;color:var(--text-muted);margin-bottom:14px;line-height:1.5;">Complete your selections to place the order.</p>' +
        '<div class="mdc-tip-wrap" data-tip="Missing: '+missingAttr+'">' +
        '<button class="btn btn-teal mdc-next-btn" disabled style="pointer-events:none;width:100%;margin-top:0;">Add to Cart →</button>' +
        '</div>';
    }
  }
  return '<div class="mdc-step '+cls+'" id="sb-'+pid+'-summary"><div class="mdc-step-hd" onclick="mdcEditStep(\''+pid+'\',\'summary\')">' +
    '<div class="mdc-step-num">3</div><span class="mdc-step-ttl">Review &amp; Order</span>' +
    '</div><div class="mdc-step-bd"><div class="mdc-step-bd-in">'+body+'</div></div></div>';
}

function mdcRenderCard(p) {
  var pid = p.id; var isOpen = mdcOpenId === pid; var prev = mdcHdrPreview(pid);
  return '<div class="pat-card'+(isOpen?' open':'')+'" id="pc-'+pid+'">' +
    '<div class="pat-hdr" onclick="mdcTogglePat(\''+pid+'\')">' +
    '<img class="pat-thumb" src="'+p.cardImg+'" alt="'+p.name+'" loading="lazy" onerror="this.outerHTML=\'<div class=&quot;pat-thumb-ph&quot;>🪷</div>\'">' +
    '<div class="pat-hdr-info"><h2 class="pat-nm">'+p.name+'</h2><p class="pat-mt">'+p.fabric+' · '+p.colors.length+(p.colors.length===1?' colorway':' colorways')+' — pick one per person</p>' +
    '<p class="pat-pv" id="pp-'+pid+'">'+prev+'</p></div>' +
    '<div class="pat-chev">'+MDC_SVG_CHEV+'</div></div>' +
    '<div class="pat-body"><div class="pat-body-in" id="pbi-'+pid+'">'+(isOpen?mdcRenderSteps(pid):'')+' </div></div></div>';
}
function mdcRenderSteps(pid) { return mdcRenderWho(pid)+mdcRenderCfg(pid)+mdcRenderSum(pid); }
function mdcRenderAll() {
  var el = document.getElementById('mdcPatGrid');
  if (el) el.innerHTML = MDC_PATTERNS.map(mdcRenderCard).join('');
}
function mdcRefresh(pid) {
  var body = document.getElementById('pbi-'+pid);
  if (body) body.innerHTML = mdcRenderSteps(pid);
  var prev = document.getElementById('pp-'+pid);
  if (prev) prev.textContent = mdcHdrPreview(pid);
}
function mdcTogglePat(pid) {
  if (mdcOpenId === pid) {
    var card = document.getElementById('pc-'+pid);
    if (card) card.classList.remove('open');
    mdcOpenId = null;
  } else {
    if (mdcOpenId) { var prev2 = document.getElementById('pc-'+mdcOpenId); if(prev2) prev2.classList.remove('open'); }
    mdcOpenId = pid;
    mdcAccState[pid].step = mdcFirstIncomplete(pid);
    var card2 = document.getElementById('pc-'+pid);
    if (card2) card2.classList.add('open');
    mdcRefresh(pid);
  }
}
function mdcAdvance(pid, fromStep) {
  var next = {who:'configure',configure:'summary'};
  mdcAccState[pid].step = next[fromStep] || 'summary';
  mdcRefresh(pid);
  setTimeout(function(){
    var t = document.getElementById('sb-'+pid+'-'+mdcAccState[pid].step);
    if(t) t.scrollIntoView({behavior:'smooth',block:'nearest'});
  }, 60);
}
function mdcEditStep(pid, s) {
  if (s !== 'summary' && !mdcStepDone(pid,s) && !mdcCanEnter(pid,s)) return;
  mdcAccState[pid].step = s; mdcRefresh(pid);
}
function mdcToggleMom(pid) {
  var st = mdcAccState[pid]; st.momSelected = !st.momSelected;
  if (!st.momSelected) st.mom = { colorIdx: null, style: null, size: null };
  mdcRefresh(pid);
}
function mdcSetKidCount(pid, type, delta) {
  var st = mdcAccState[pid];
  var arr = type === 'girl' ? 'girls' : 'boys';
  var cnt = type === 'girl' ? 'girlCount' : 'boyCount';
  var newCount = Math.max(0, Math.min(4, st[cnt] + delta));
  st[cnt] = newCount;
  while (st[arr].length > newCount) st[arr].pop();
  while (st[arr].length < newCount) {
    st[arr].push(type === 'girl' ? { colorIdx: null, style: null, size: null } : { colorIdx: null, size: null });
  }
  mdcRefresh(pid);
}
function mdcSetColor(pid, person, idx, kidIdx) {
  var st = mdcAccState[pid];
  if (person === 'mom') st.mom.colorIdx = idx;
  else if (person === 'girl') st.girls[kidIdx].colorIdx = idx;
  else st.boys[kidIdx].colorIdx = idx;
  mdcRefresh(pid);
}
function mdcSetStyle(pid, person, style, kidIdx) {
  var st = mdcAccState[pid];
  if (person === 'mom') st.mom.style = style;
  else if (person === 'girl') st.girls[kidIdx].style = style;
  mdcRefresh(pid);
}
function mdcSetSize(pid, person, sz, kidIdx) {
  var st = mdcAccState[pid];
  if (person === 'mom') st.mom.size = sz;
  else if (person === 'girl') st.girls[kidIdx].size = sz;
  else st.boys[kidIdx].size = sz;
  mdcRefresh(pid);
}
function mdcResetPat(pid) { mdcAccState[pid] = mdcFreshState(); mdcRefresh(pid); }
function mdcAddToCartForPat(pid) {
  var st = mdcAccState[pid];
  var pat = MDC_PATTERNS.find(function(x){return x.id===pid;});
  var total = 0; var detailParts = [];
  if (st.momSelected) {
    var mpr = st.mom; total += mdcGetPrice(pat.fabric,'mom',mpr.style,mpr.size);
    detailParts.push('Mom ['+mdcStyleCode('mom',mpr.style)+']: '+pat.colors[mpr.colorIdx].name+' · '+mpr.size);
  }
  st.girls.forEach(function(gpr, i) {
    total += mdcGetPrice(pat.fabric,'girl',gpr.style,gpr.size);
    var gl = st.girlCount===1?'Girl':'Girl '+(i+1);
    detailParts.push(gl+' ['+mdcStyleCode('girl',gpr.style)+']: '+pat.colors[gpr.colorIdx].name+' · '+gpr.size);
  });
  st.boys.forEach(function(bpr, i) {
    total += mdcGetPrice(pat.fabric,'boy',null,bpr.size);
    var bl = st.boyCount===1?'Boy':'Boy '+(i+1);
    detailParts.push(bl+' [BK]: '+pat.colors[bpr.colorIdx].name+' · '+bpr.size);
  });
  cart.push({
    id: 'mdc-'+Date.now(),
    name: pat.name+" Combo ("+pat.sku+")",
    sku: pat.sku,
    price: total,
    qty: 1,
    selectedSize: detailParts.join(' | '),
    fabric: pat.fabric,
    image: pat.cardImg,
    series: "Mother's Day Combo",
    allowCart: true
  });
  renderCart(); saveCart(); openCart();
  showToast("Combo added to cart!", 'success');
}