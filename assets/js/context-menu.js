/* AARK — custom right-click menu + image protection */
/* ── CUSTOM CONTEXT MENU + IMAGE PROTECTION ──────────────── */
(function () {
  const menu = document.getElementById('ctx-menu');
  let linkUrl = '', imgSrc = '';

  /* Resolve the product/collection URL from any element inside a card.
     Always returns a full absolute URL so window.open() reliably passes
     the hash to the new tab on any origin (localhost or production). */
  function resolveLink(el) {
    const target = el.closest('[data-href]');
    if (!target) return null;
    // Build full URL from current origin — works on localhost AND production
    const base = window.location.href.split('#')[0];
    return base + target.dataset.href;
  }

  function positionMenu(e) {
    const W = 276, H = menu.scrollHeight || 360;
    let x = e.clientX, y = e.clientY;
    if (x + W > window.innerWidth  - 6) x = window.innerWidth  - W - 6;
    if (y + H > window.innerHeight - 6) y = window.innerHeight - H - 6;
    if (y < 6) y = 6;
    menu.style.left = x + 'px';
    menu.style.top  = y + 'px';
  }
  function showMenu(e) { positionMenu(e); menu.classList.add('show'); }
  function hideMenu()  { menu.classList.remove('show'); }

  /* Single capture-phase handler — catches everything before browser acts */
  const HOME_URL = window.location.href.split('#')[0].replace(/[^/]*$/, '') + 'index.html';

  document.addEventListener('contextmenu', function (e) {
    const onLogo = !!e.target.closest('.header');
    const onCard = !!e.target.closest('.product-card, .ace-item, .sc-card');
    const onImg  = e.target.tagName === 'IMG';

    if (onLogo) {
      e.preventDefault();
      menu.classList.add('ctx-mode-logo');
      menu.classList.remove('ctx-mode-card');
      showMenu(e);
      return;
    }

    /* Block native menu on images always, and on cards always */
    if (onImg || onCard) e.preventDefault();

    const url = resolveLink(e.target);
    if (!url) { hideMenu(); return; }

    menu.classList.remove('ctx-mode-logo');
    menu.classList.add('ctx-mode-card');
    linkUrl = url;
    imgSrc  = (e.target.tagName === 'IMG')
              ? e.target.src
              : (e.target.closest('.product-card, .ace-item, .sc-card')
                   ?.querySelector('img')?.src || '');
    showMenu(e);
  }, true); /* capture=true: fires before browser's native image menu */

  /* Open helpers */
  function openTab(url) {
    /* No third arg = browser decides tab vs window (always tab in modern browsers) */
    if (url) window.open(url, '_blank');
  }
  function openWin(url) {
    if (!url) return;
    // Open as a sized popup window. Same-origin URL so noopener is not needed;
    // including it causes Chrome to treat window.open() as a blocked popup on
    // some configurations and makes the return value null (undetectable failure).
    const win = window.open(url, '_blank', 'width=1280,height=860,left=120,top=80');
    // Fallback: if the popup was blocked, open in a new tab instead.
    if (!win || win.closed) window.open(url, '_blank');
  }
  function copy(text) { navigator.clipboard?.writeText(text).catch(() => {}); }
  function toast(msg) {
    const t = document.createElement('div');
    t.textContent = msg;
    Object.assign(t.style, {
      position: 'fixed', bottom: '24px', left: '50%',
      transform: 'translateX(-50%)',
      background: 'rgba(0,0,0,0.78)', color: 'white',
      padding: '8px 20px', borderRadius: '8px',
      fontSize: '.8rem', zIndex: '99999',
      backdropFilter: 'blur(8px)', pointerEvents: 'none',
    });
    document.body.appendChild(t);
    setTimeout(() => { t.style.opacity = '0'; setTimeout(() => t.remove(), 350); }, 1800);
  }

  /* Wire up menu items */
  document.getElementById('ctx-logo-tab')
    .addEventListener('click', () => { openTab(HOME_URL); hideMenu(); });
  document.getElementById('ctx-logo-win')
    .addEventListener('click', () => { openWin(HOME_URL); hideMenu(); });

  document.getElementById('ctx-tab')
    .addEventListener('click', () => { openTab(linkUrl); hideMenu(); });

  document.getElementById('ctx-win')
    .addEventListener('click', () => { openWin(linkUrl); hideMenu(); });

  document.getElementById('ctx-split')
    .addEventListener('click', () => { openTab(linkUrl); hideMenu(); });

  document.getElementById('ctx-incognito')
    .addEventListener('click', () => { openTab(linkUrl); hideMenu(); });

  document.getElementById('ctx-as')
    .addEventListener('click', () => { openTab(linkUrl); hideMenu(); });

  document.getElementById('ctx-qr')
    .addEventListener('click', () => {
      openTab('https://qr.io/?url=' + encodeURIComponent(linkUrl));
      hideMenu();
    });

  document.getElementById('ctx-save-link')
    .addEventListener('click', () => {
      const a = Object.assign(document.createElement('a'), { href: linkUrl, download: '' });
      a.click(); hideMenu();
    });

  document.getElementById('ctx-copy-link')
    .addEventListener('click', () => { copy(linkUrl); toast('Link copied'); hideMenu(); });

  document.getElementById('ctx-img-tab')
    .addEventListener('click', () => { openTab(linkUrl); hideMenu(); });

  document.getElementById('ctx-img-win')
    .addEventListener('click', () => { openWin(linkUrl); hideMenu(); });

  document.getElementById('ctx-copy-img-url')
    .addEventListener('click', () => { copy(imgSrc); toast('Image address copied'); hideMenu(); });

  document.getElementById('ctx-lens')
    .addEventListener('click', () => {
      openTab('https://lens.google.com/uploadbyurl?url=' + encodeURIComponent(imgSrc));
      hideMenu();
    });

  /* Close handlers */
  document.addEventListener('click',   () => hideMenu());
  document.addEventListener('keydown', e => { if (e.key === 'Escape') hideMenu(); });
  document.addEventListener('scroll',  () => hideMenu(), true);
})();

/* Riju collection card — swatch strip pattern preview */
(function () {
  const mainImg   = document.getElementById('rijuCollectionImg');
  const labelEl   = document.getElementById('rijuPatternLabel');
  const swatches  = document.querySelectorAll('.riju-swatch');
  if (!mainImg || !swatches.length) return;

  function setActive(swatch) {
    swatches.forEach(s => s.classList.remove('active'));
    swatch.classList.add('active');
    mainImg.src = swatch.dataset.img;
    if (labelEl) labelEl.textContent = swatch.dataset.name + ' · 6 Patterns';
  }

  swatches.forEach(swatch => {
    swatch.addEventListener('mouseenter', () => {
      mainImg.src = swatch.dataset.img;
      if (labelEl) labelEl.textContent = swatch.dataset.name + ' · 6 Patterns';
    });
    swatch.addEventListener('mouseleave', () => {
      const active = document.querySelector('.riju-swatch.active');
      if (active) {
        mainImg.src = active.dataset.img;
        if (labelEl) labelEl.textContent = active.dataset.name + ' · 6 Patterns';
      }
    });
    swatch.addEventListener('click', () => setActive(swatch));
  });
}());
