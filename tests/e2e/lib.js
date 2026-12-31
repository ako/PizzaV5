// Steps that several tests share. Everything goes through the browser, as a guest would do it.
const { test: base, expect } = require('playwright/test');

/** Signs the guest session out. A trial license admits only a few sessions at a time, so a test never leaves one behind. */
async function signOut(page) {
  if (process.env.TARGET === 'prototype' || page.isClosed()) return;
  await page.unrouteAll({ behavior: 'ignoreErrors' }).catch(() => {});
  await page.context().setOffline(false).catch(() => {});
  await page.waitForFunction(() => window.mx && window.mx.logout && window.mx.session && window.mx.session.sessionData, null, { timeout: 5000 }).catch(() => {});
  await page.route('**/xas/**', r => /get_session_data/.test(r.request().postData() || '') ? r.abort() : r.fallback());
  const logout = async () => {
    const done = page.waitForResponse(r => /"logout"/.test(r.request().postData() || ''), { timeout: 2000 }).then(() => true, () => false);
    await page.evaluate(() => { window.mx.logout(); }).catch(() => {});
    return done;
  };
  if (await logout()) return;
  await page.unrouteAll({ behavior: 'ignoreErrors' }).catch(() => {});
  await page.goto('/p/lookup').catch(() => {});
  await page.locator('#f-order').waitFor({ timeout: 5000 }).catch(() => {});
  await logout();
}
const test = base.extend({
  page: async ({ page }, use) => { await use(page); await signOut(page); },
});

const ADDRESS = { line1: '2290 Mission Street', line2: 'Apt 5', city: 'San Francisco', state: 'CA', zip: '94110' };
const CONTACT = { name: 'Taylor Brooks', email: 'taylor.brooks@example.com', phone: '(415) 555-0128' };

/** Opens a page and waits until its data is there. */
async function open(page, path) {
  await page.goto('/p/' + path);
  await page.locator('main#main').first().waitFor();
  await settled(page);
}
/** Waits until the client has no request under way for a moment. */
async function settled(page) {
  await page.waitForLoadState('networkidle').catch(() => {});
  await page.evaluate(() => document.fonts.ready.then(() => true));
}
const quickAdd = (page, name) => page.getByRole('button', { name: new RegExp('^Add ' + name) }).first();
/** Adds products with their quick-add button and waits for the cart badge. */
async function add(page, category, ...names) {
  await open(page, 'menu/' + category);
  for (const name of names) {
    const cart = page.getByRole('button', { name: /^Cart \(manifest/ }).first();
    const before = await cart.getAttribute('aria-label');
    await quickAdd(page, name).click();
    await expect(cart).not.toHaveAttribute('aria-label', before);
  }
}
async function fill(page, values) {
  for (const [field, value] of Object.entries(values)) await page.locator('#f-' + field).fill(value);
  await page.keyboard.press('Tab');
  await settled(page);
}
const execute = page => page.getByRole('button', { name: /^Place order and pay/ }).filter({ visible: true });
/** Checks out the cart that is there and waits for the confirmation. Returns the order number, such as MX-1050. */
async function order(page, { pickup = false, address = ADDRESS, contact = CONTACT, card } = {}) {
  await open(page, 'checkout');
  if (pickup) await page.getByRole('radio', { name: /PICKUP/ }).click();
  await fill(page, pickup ? contact : { ...address, ...contact });
  if (card) await page.getByRole('radio', { name: card }).click();
  await execute(page).click();
  if (card && !/4242|4444|Pay/.test(card)) return null;
  await page.waitForURL(/confirmation/, { timeout: 20_000 });
  return page.url().match(/(\d+)$/)[1].replace(/^/, 'MX-');
}
/** Runs a statement on the database of the local app. Tests use it only to skip waiting time and to prepare a situation. */
function db(sql) {
  const { execFileSync } = require('child_process');
  const env = { PGPASSWORD: 'mendix', ...process.env };
  return execFileSync('psql', ['-h', '127.0.0.1', '-U', 'mendix', process.env.DB_NAME || 'gitpizza', '-Atq', '-c', sql], { env }).toString().trim();
}
const number = order => String(order).replace('MX-', '');
const status = order => db(`select status from "ordering$pizzaorder" where ordernumber = ${number(order)}`);
/** Lets the kitchen and the couriers finish their current step at once, again and again, until the order has the given status. */
async function forward(order, target) {
  for (let i = 0; i < 60; i++) {
    if (status(order) === target) return;
    db(`update "ordering$pizzaorder" set nextstepat = now() at time zone 'utc' where ordernumber = ${number(order)} and nextstepat > now() at time zone 'utc';
        update "simulation$courier" set nextstepat = now() at time zone 'utc' where status <> 'OFF_DUTY' and nextstepat > now() at time zone 'utc'`);
    await new Promise(r => setTimeout(r, 400));
  }
  throw new Error(`${order} is ${status(order)}, not ${target}`);
}
const cartButton = page => page.getByRole('button', { name: /^Cart \(manifest/ }).first();
async function openCart(page) { await cartButton(page).click(); await page.locator('.drawer').waitFor(); }
const toast = (page, text) => page.locator('.toast').filter({ hasText: text });
/** True when the page can be scrolled sideways. */
const sideways = page => page.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1);
/** Opens the configurator of a pizza and gives the parts the tests look at. */
async function configure(page, key) {
  await open(page, 'configure/' + key);
  await page.locator('.ctabar').waitFor();
  const c = {
    size: name => page.getByRole('radiogroup', { name: 'Size' }).getByRole('radio', { name: new RegExp(name, 'i') }),
    option: name => page.locator('.opts .opt').filter({ hasText: name }),
    extra: name => page.locator('.xopt').filter({ hasText: name }),
    recipe: name => page.locator('.ing').filter({ hasText: name }),
    price: page.locator('.sum-row').filter({ hasText: 'Unit price' }).locator('.price'),
    total: page.locator('.ctabar .t-price-lg'),
    manifest: async () => JSON.parse((await page.locator('.manifest pre').textContent())),
    commit: page.locator('.ctabar').getByRole('button', { name: /Add to cart|Update this line/ }),
  };
  return c;
}
const PHONE = { width: 390, height: 844 }, TABLET = { width: 820, height: 1180 }, DESKTOP = { width: 1440, height: 900 };
module.exports = { configure, db, status, forward, cartButton, openCart, toast, sideways, PHONE, TABLET, DESKTOP, signOut, test, expect, open, settled, add, quickAdd, fill, execute, order, ADDRESS, CONTACT };
