/**
 * Sitewide promotion bar.
 *
 * Everything it shows comes from coupons.json — the same file the checkout and
 * the server price against — so there is one source of truth and no second place
 * to edit when an offer changes:
 *
 *   featured            which code to advertise ("" or unknown → no banner)
 *   coupons[code].label the offer wording
 *   coupons[code].from  / .until   when it runs (inclusive IST dates)
 *
 * It retires itself the moment the offer's last day passes in IST, so nobody has
 * to remember to take it down. Fails silent: any problem and the page is simply
 * unchanged.
 */
(function () {
  'use strict';

  var DISMISS_PREFIX = 'aark_promo_dismissed:';

  function istEndInstant(untilYmd) {
    // inclusive last day → the offer dies at midnight IST that night
    var start = Date.parse(untilYmd + 'T00:00:00+05:30');
    return isNaN(start) ? null : start + 24 * 60 * 60 * 1000;
  }

  function istTodayYmd() {
    return new Date(Date.now() + (5 * 60 + 30) * 60000).toISOString().slice(0, 10);
  }

  function remainingText(endMs) {
    var ms = endMs - Date.now();
    if (ms <= 0) return null;
    var days = Math.floor(ms / 86400000);
    if (days >= 2) return days + ' days left';
    var hours = Math.floor(ms / 3600000);
    if (hours >= 2) return hours + ' hours left';
    var mins = Math.max(1, Math.floor(ms / 60000));
    return mins + (mins === 1 ? ' minute left' : ' minutes left');
  }

  function injectStyles() {
    if (document.getElementById('aark-promo-style')) return;
    var css = [
      // ivory, so the bar reads as an offer rather than as part of the teal header
      '.aark-promo{position:fixed;top:0;left:0;right:0;z-index:1001;',
      '  background:#f6f1e7;color:#1d1d1d;font-family:var(--sans,"Jost",sans-serif);',
      '  border-bottom:1px solid #e3d9c4}',
      '.aark-promo__in{max-width:1400px;margin:0 auto;padding:9px 44px 9px 20px;',
      '  display:flex;align-items:center;justify-content:center;gap:10px 14px;flex-wrap:wrap;',
      '  font-size:.82rem;letter-spacing:.02em;line-height:1.35;text-align:center}',
      '.aark-promo__offer{font-weight:500}',
      '.aark-promo__sep{color:#b9ad92}',
      '.aark-promo__code{display:inline-flex;align-items:center;gap:7px;',
      '  background:#008080;border:1px solid #008080;',
      '  color:#fff;border-radius:4px;padding:3px 10px;font-size:.8rem;font-family:inherit;',
      '  letter-spacing:.09em;font-weight:600;cursor:pointer;transition:background .2s}',
      '.aark-promo__code:hover{background:#006d6d}',
      '.aark-promo__code small{font-weight:400;letter-spacing:.02em;opacity:.85;font-size:.72rem}',
      '.aark-promo__left{color:#6b6252;font-variant-numeric:tabular-nums}',
      '.aark-promo__x{position:absolute;top:50%;right:12px;transform:translateY(-50%);',
      '  background:none;border:none;color:#8d8372;font-size:1.25rem;',
      '  line-height:1;padding:4px 8px;cursor:pointer;font-family:inherit}',
      '.aark-promo__x:hover{color:#1d1d1d}',
      '@media(max-width:620px){',
      '  .aark-promo__in{padding:8px 38px 8px 14px;font-size:.76rem;gap:7px 10px}',
      '  .aark-promo__sep{display:none}',
      '  .aark-promo__code{padding:2px 8px;font-size:.74rem}',
      '  .aark-promo__code small{display:none}}'
    ].join('');
    var el = document.createElement('style');
    el.id = 'aark-promo-style';
    el.textContent = css;
    document.head.appendChild(el);
  }

  // The site headers are position:fixed at top:0, so the bar has to move them
  // down rather than simply sit above them.
  function layout(bar) {
    var header = document.querySelector('.header, .co-header');
    var basePad = parseFloat(getComputedStyle(document.body).paddingTop) || 0;

    function apply() {
      var h = bar.offsetHeight;
      document.body.style.paddingTop = (basePad + h) + 'px';
      if (header) header.style.top = h + 'px';
      document.documentElement.style.setProperty('--aark-promo-h', h + 'px');
    }
    apply();
    window.addEventListener('resize', apply);
    if (window.ResizeObserver) new ResizeObserver(apply).observe(bar);

    return function undo() {
      window.removeEventListener('resize', apply);
      document.body.style.paddingTop = basePad ? basePad + 'px' : '';
      if (header) header.style.top = '';
      document.documentElement.style.removeProperty('--aark-promo-h');
    };
  }

  function build(code, def, endMs) {
    injectStyles();

    var bar = document.createElement('div');
    bar.className = 'aark-promo';
    bar.setAttribute('role', 'region');
    bar.setAttribute('aria-label', 'Current offer');

    var inner = document.createElement('div');
    inner.className = 'aark-promo__in';

    var offer = document.createElement('span');
    offer.className = 'aark-promo__offer';
    offer.textContent = def.label;

    var sep = document.createElement('span');
    sep.className = 'aark-promo__sep';
    sep.textContent = '·';

    var btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'aark-promo__code';
    btn.title = 'Copy code';
    var codeText = document.createElement('span');
    codeText.textContent = code;
    var hint = document.createElement('small');
    hint.textContent = 'tap to copy';
    btn.appendChild(codeText);
    btn.appendChild(hint);
    btn.addEventListener('click', function () {
      var done = function () {
        var was = codeText.textContent;
        codeText.textContent = 'Copied';
        hint.style.visibility = 'hidden';
        setTimeout(function () { codeText.textContent = was; hint.style.visibility = ''; }, 1400);
      };
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(code).then(done, function () {});
      }
    });

    var left = document.createElement('span');
    left.className = 'aark-promo__left';
    left.textContent = remainingText(endMs) || '';

    var x = document.createElement('button');
    x.type = 'button';
    x.className = 'aark-promo__x';
    x.setAttribute('aria-label', 'Dismiss offer');
    x.innerHTML = '&times;';

    inner.appendChild(offer);
    inner.appendChild(sep);
    inner.appendChild(btn);
    if (left.textContent) {
      var sep2 = sep.cloneNode(true);
      inner.appendChild(sep2);
      inner.appendChild(left);
    }
    bar.appendChild(inner);
    bar.appendChild(x);
    document.body.insertBefore(bar, document.body.firstChild);

    var undo = layout(bar);

    x.addEventListener('click', function () {
      try { localStorage.setItem(DISMISS_PREFIX + code + ':' + def.until, '1'); } catch (e) {}
      undo();
      bar.remove();
      clearInterval(tick);
    });

    // keep the countdown honest, and pull the bar once the offer is over
    var tick = setInterval(function () {
      var t = remainingText(endMs);
      if (!t) { undo(); bar.remove(); clearInterval(tick); return; }
      left.textContent = t;
    }, 60000);
  }

  async function init() {
    try {
      var res = await fetch('coupons.json', { cache: 'no-cache' });
      if (!res.ok) return;
      var data = await res.json();
      var code = data.featured;
      var def = code && data.coupons && data.coupons[code];
      if (!def || !def.label) return;

      var today = istTodayYmd();
      if (def.from && today < def.from) return;
      if (def.until && today > def.until) return;

      var endMs = def.until ? istEndInstant(def.until) : null;
      if (endMs && endMs <= Date.now()) return;

      try {
        if (localStorage.getItem(DISMISS_PREFIX + code + ':' + def.until)) return;
      } catch (e) {}

      build(code, def, endMs);
    } catch (e) {
      /* no banner; the page is untouched */
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
