// Steps that several tests share. Everything goes through the browser, as a guest would do it.
const { test: base, expect } = require('playwright/test');

/** Signs the guest session out. A trial license admits only a few sessions at a time, so a test never leaves one behind. */
async function signOut(page) {
  if (process.env.TARGET === 'prototype' || page.isClosed()) return;
  await page.unrouteAll({ behavior: 'ignoreErrors' }).catch(() => {});
  await page.context().setOffline(false).catch(() => {});
  await page.route('**/xas/**', r => /get_session_data/.test(r.request().postData() || '') ? r.abort() : r.fallback());
  const done = page.waitForResponse(r => /"logout"/.test(r.request().postData() || ''), { timeout: 3000 }).catch(() => {});
  await page.evaluate(() => { window.mx.logout(); }).catch(() => {});
  await done;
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
module.exports = { signOut, test, expect, open, settled, add, quickAdd, fill, execute, order, ADDRESS, CONTACT };
