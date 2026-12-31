// Pixel comparison with the clickable prototype.
//
// Every scene brings the prototype and the app into the same state. `TARGET=prototype ... --update-snapshots=all` photographs
// the prototype into reference/; a normal run compares the app with those pictures. Only values that differ by nature
// (order numbers, hashes, clock times, live kitchen figures) are masked; a mask still shows the size of what it covers.
const { test, expect, open, settled, add, fill, execute, order, ADDRESS, CONTACT } = require('./lib');
const PROTO = process.env.TARGET === 'prototype';
const SITE = process.env.PROTOTYPE_URL || 'https://gitpizza.mecowhy.dev/';
const KEY = 'gitpizza-proto-lite-v1';
const D = { type: 'DELIVERY', method: 'CARD', card: 'VISA_4242', tip: 'FIFTEEN' };
const EMPTY = { ...D, addr: { line1: '', line2: '', city: 'San Francisco', state: 'CA', zip: '', notes: '' }, contact: { name: '', email: '', phone: '' } };
const FILLED = { ...D, addr: { ...ADDRESS, notes: '' }, contact: CONTACT };
const pizza = (p, crust, sauce, cheese) => ({ p, size: 'MEDIUM', qty: 1, crust, sauce, cheese, extras: [], removed: [] });
const ROOT = 'The Root Pizza';

/** The prototype with a given stored state. */
async function proto(page, file, state = {}) {
  await page.goto(SITE + 'customer/SCR-01-home.html');
  await page.evaluate(([key, s, codes]) => {
    localStorage.clear();
    const lines = codes.map(c => window.GP.defaultLine(c));
    localStorage.setItem(key, JSON.stringify({ cart: { lines, coupon: null }, speed: 1, seq: 1047, orders: [], sims: {}, pendingOrder: null, lastOrder: null, ...s }));
  }, [KEY, { checkout: state.checkout || EMPTY }, state.cart || []]);
  await page.goto(SITE + 'customer/' + file);
  await page.waitForLoadState('networkidle');
  await page.addStyleTag({ content: '.proto-fab, .proto-panel, .toasts { display: none !important; }' });
}
const execProto = page => execute(page).click();

/** Texts on which a user story overrules the prototype. The reference shows the text of the story. */
const say = (page, selector, from, to) => page.locator(selector).evaluateAll((all, [a, b]) => all.forEach(e => { e.innerHTML = e.innerHTML.replace(new RegExp(a, 'g'), b); }), [from, to]);
async function followStories(page) {
  for (const [n, word] of [[1, 'MILD'], [2, 'MEDIUM'], [3, 'HOT']]) await say(page, '.chip', `HOTFIX_SPICY ${n}/3`, `HOTFIX_SPICY: ${word}`); // US-021, US-026
  await say(page, 'p', ' Values shown are an example\\.', '');
  await say(page, '.xopt .vt', 'unavailable today', 'SOLD_OUT'); // US-051
  await say(page, '.o-sub', '^choose a demo test card', 'simulated — choose a demo test card'); // US-101
  await say(page, '.modal .notice.error > div', '^.*Card declined by issuer.*$', 'Card declined by issuer. Attempt 1 of 3 failed. Choose a payment method and retry, or cancel the order. Your manifest is unchanged.'); // US-105
  for (const [from, to] of [['Pipeline Transit Fee', 'PIPELINE_TRANSIT_FEE'], ['Sales tax 8\\.625 %', 'SALES_TAX (8.625%)'], ['SALES_TAX 8\\.625 %', 'SALES_TAX (8.625%)']]) await say(page, 'main .sum-row .lbl', from, to); // US-076, US-166
  await say(page, '.co .sum-row .lbl', 'Courier tip 15 %', 'COURIER_TIP (15%)'); // US-076
  await say(page, '.field-ok', ' ZIP ', ' ZONE_OK · ZIP '); // US-083
  await say(page, '.field-ok', ' — in delivery zone', '');
  await say(page, 'p.mt-16', '^Prototype example.*$', '');
  await say(page, '.empty-panel h2, main h2.t-h3', 'grep: no matches for', 'grep: no modules match'); // US-027
}
const paid = async (p, last) => { await proto(p, 'SCR-06-checkout.html?ok=1', { cart: ['PZ-05', 'DR-01'], checkout: FILLED }); await execute(p).click(); await p.waitForURL(/SCR-07/); if (last) await p.waitForURL(/SCR-08/, { timeout: 20_000 }); };
const placed = async p => { await add(p, 'pizzas', 'Inferno Payload'); await add(p, 'drinks', 'Mate Compiler Tonic'); };
const LIVE = ['.ts', '.modal-head .t-micro', '#hash', '.tiles .t-price-lg', '.tiles .t-small', '.tiles .t-micro', '.eta-row', '.trk-head .t-small', '.stage-detail', '.hashbox .t-small', '.term-body', 'p.t-body-long', '.panel input', '.panel p strong'];

/** name, how to get there in the prototype, how to get there in the app, what to mask. */
const SCENES = [
  { name: 'home', proto: p => proto(p, 'SCR-01-home.html'), app: p => open(p, 'home'), mask: ['.kpi', '.kpis', '[data-kpi]'] },
  { name: 'menu-pizzas', proto: p => proto(p, 'SCR-02-menu.html'), app: p => open(p, 'menu/pizzas') },
  { name: 'menu-sides', proto: p => proto(p, 'SCR-02-menu.html?cat=SIDES'), app: p => open(p, 'menu/sides') },
  { name: 'menu-drinks', proto: p => proto(p, 'SCR-02-menu.html?cat=DRINKS'), app: p => open(p, 'menu/drinks') },
  { name: 'menu-desserts', proto: p => proto(p, 'SCR-02-menu.html?cat=DESSERTS'), app: p => open(p, 'menu/desserts') },
  { name: 'menu-search', proto: p => proto(p, 'SCR-02-menu.html?q=mushroom'), app: p => open(p, 'search/mushroom'), hide: ['.group-head'] /* US-027 groups the results */ },
  { name: 'menu-no-results', proto: p => proto(p, 'SCR-02-menu.html?q=anchovies'), app: p => open(p, 'search/anchovies') },
  { name: 'configure', proto: p => proto(p, 'SCR-03-pizza-configurator.html?p=PZ-01'), app: p => open(p, 'configure/root-pizza'), hide: ['.grid-2.group', '.conf-right .grid-2'] /* US-052 lists every price line */ },
  { name: 'checkout-empty-form', proto: p => proto(p, 'SCR-06-checkout.html?ok=1', { cart: ['PZ-05', 'DR-01'] }), app: async p => { await add(p, 'pizzas', 'Inferno Payload'); await add(p, 'drinks', 'Mate Compiler Tonic'); await open(p, 'checkout'); } },
  { name: 'checkout-filled', proto: p => proto(p, 'SCR-06-checkout.html?ok=1', { cart: ['PZ-05', 'DR-01'], checkout: FILLED }), app: async p => { await add(p, 'pizzas', 'Inferno Payload'); await add(p, 'drinks', 'Mate Compiler Tonic'); await open(p, 'checkout'); await fill(p, { ...ADDRESS, ...CONTACT }); } },
  { name: 'lookup', proto: p => proto(p, 'SCR-10-track-order-lookup.html'), app: p => open(p, 'lookup') },
  { name: 'not-found', proto: p => proto(p, 'SCR-40-not-found.html'), app: p => open(p, 'not-found'), mask: ['.err-wrap > .t-micro'] },
  { name: 'error', proto: p => proto(p, 'SCR-41-unexpected-error.html'), app: p => open(p, 'error'), mask: ['.err-wrap > .t-micro'] },
  { name: 'cart-drawer', part: '.drawer', proto: p => proto(p, 'SCR-05-cart.html?ok=1', { cart: ['PZ-05', 'DR-01'] }), app: async p => { await placed(p); await p.getByRole('button', { name: /^Cart \(manifest/ }).first().click(); await p.locator('.drawer').waitFor(); } },
  { name: 'item-info', part: '.modal', proto: p => proto(p, 'SCR-04-item-info.html?p=PZ-04'), app: async p => { await open(p, 'menu/pizzas'); await p.getByRole('button', { name: /^Details, allergens and nutrition of Binary BBQ/ }).click(); await p.locator('.modal').waitFor(); } },
  { name: 'payment-failed', part: '.modal.sheet', mask: LIVE,
    proto: async p => { await proto(p, 'SCR-06-checkout.html?ok=1', { cart: ['PZ-05', 'DR-01'], checkout: { ...FILLED, card: 'VISA_0002' } }); await execute(p).click(); await p.getByRole('button', { name: /Retry payment/ }).waitFor({ timeout: 20_000 }); },
    app: async p => { await placed(p); await order(p, { card: /0002/, stay: true }); await p.getByRole('button', { name: /^Retry payment/ }).waitFor({ timeout: 20_000 }); } },
  { name: 'confirmation', part: '.modal.wide', mask: LIVE, proto: p => paid(p, true), app: async p => { await placed(p); await order(p); await p.locator('.tiles').waitFor(); } },
  { name: 'tracking', mask: [...LIVE, ], hide: ['.dest .nm', '.sum-row', '.paid-with'], /* US-131 adds the amounts and the address */ proto: async p => { await paid(p, true); await p.getByRole('link', { name: /Track this order/ }).click(); await p.locator('.pipeline').waitFor(); await p.addStyleTag({ content: '.proto-fab, .proto-panel, .toasts { display: none !important; }' }); }, app: async p => { await placed(p); await open(p, 'order/' + await order(p)); } },
  { name: 'receipt', mask: ['.det .stack-lg .panel .t-small', '.det .stack-lg .panel .t-micro', '.mt-16 > .t-micro'], hide: ['.sidebar nav > :last-child:has(.live)', '.sidebar [aria-label*="active order" i]'], proto: p => proto(p, 'SCR-13-order-detail-and-receipt.html?id=MX-1014'), app: async p => { await open(p, 'lookup'); await p.locator('#f-order').fill('1014'); await p.locator('#f-email').fill('jordan.lee@example.com'); await p.getByRole('button', { name: 'Find order' }).click(); await p.locator('.pipeline').waitFor(); await open(p, 'receipt/MX-1014'); } },
];

for (const s of SCENES) {
  test(s.name, async ({ page }) => {
    await (PROTO ? s.proto(page) : s.app(page));
    await settled(page);
    await page.evaluate(() => { window.scrollTo(0, 0); if (document.activeElement) document.activeElement.blur(); });
    if (PROTO) await followStories(page);
    await page.addStyleTag({ content: ['.toasts', '.proto-fab', ...(page.viewportSize().width < 1024 ? ['.app-header .grep'] : []) /* US-001 keeps the search on a tablet */, '.icon-btn.flat' /* US-110 adds a close button */, '.real' /* US-061 adds the real-world name */, '.paid-at' /* US-166 adds the paid time */, '.diet-filter' /* US-033 adds the filter chips */, ...(s.hide || [])].join() + ' { display: none !important; } code { visibility: hidden; } .manifest pre { display: block !important; } .manifest .term-bar .btn { display: none; } .manifest .term-bar .hide-phone { display: inline !important; } .modal .term-body { height: 90px; overflow: hidden; }' });
    await page.mouse.move(0, 0);
    // long lists repeat the same card: 3000 pixels of a page show every kind of element
    const clip = await page.evaluate(() => ({ x: 0, y: 0, width: innerWidth, height: Math.min(3000, document.documentElement.scrollHeight) }));
    await expect(s.part ? page.locator(s.part).last() : page).toHaveScreenshot(s.name + '.png', { ...(s.part ? {} : { fullPage: true, clip }), mask: (s.mask || []).map(m => (s.part ? page.locator(s.part).last() : page).locator(m)), maskColor: '#ff00ff', maxDiffPixelRatio: s.allow || 0.0005 });
  });
}
