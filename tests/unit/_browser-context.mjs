/**
 * Loads the storefront's browser scripts (config, catalogue, app) in a stubbed
 * DOM so unit tests can call the real functions instead of a copy of them.
 * Shared by test-search.mjs and test-stock-badges.mjs.
 */
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const noop = () => {};
const el = new Proxy({}, {
  get: (_, k) => (k === 'style' || k === 'classList' || k === 'dataset') ? el
    : (k === 'innerHTML' || k === 'textContent' || k === 'value') ? ''
    : (k === 'children' || k === 'childNodes') ? [] : noop,
  set: () => true,
});

export function loadBrowserApp(names) {
  const ctx = {
    document: {
      getElementById: () => null, querySelector: () => null, querySelectorAll: () => [],
      addEventListener: noop, createElement: () => el, body: el, documentElement: el,
    },
    window: {
      addEventListener: noop, matchMedia: () => ({ matches: false, addEventListener: noop }),
      location: { hash: '', search: '' }, scrollTo: noop, innerWidth: 1280,
    },
    localStorage: { getItem: () => null, setItem: noop, removeItem: noop },
    fetch: () => ({ then: () => ({ then: () => ({ catch: noop }), catch: noop }), catch: noop }),
    // app.js logs init failures for the DOM pieces deliberately stubbed out;
    // drop those so a real error still stands out.
    console: { ...console, error: (...a) => { if (!String(a[0]).startsWith('[init]')) console.error(...a); } },
    setTimeout, clearTimeout, requestAnimationFrame: noop, navigator: { userAgent: '' },
    IntersectionObserver: class { observe() {} unobserve() {} disconnect() {} },
  };
  ctx.globalThis = ctx;
  vm.createContext(ctx);
  for (const f of ['assets/js/config.js', 'assets/js/catalog.generated.js', 'assets/js/app.js']) {
    vm.runInContext(readFileSync(f, 'utf8'), ctx, { filename: f });
  }
  vm.runInContext(`this.api = { ${names.join(', ')} };`, ctx);
  // `let` bindings in the loaded scripts are not properties of the context, so
  // tests that need to set page state (inventory, inventoryLoaded) must run
  // code inside it rather than assigning onto ctx.
  const run = code => vm.runInContext(code, ctx);
  return { api: ctx.api, ctx, run };
}
