// Steps that several tests share. Everything goes through the browser, as a guest would do it.
const { test: base, expect } = require('playwright/test');

/** Signs the guest session out. A trial license admits only a few sessions at a time, so a test never leaves one behind. */
async function signOut(page) {
  if (process.env.TARGET === 'prototype') return;
  const { token, tokens } = watch(page);
  if (!page.isClosed()) await page.goto('about:blank').catch(() => {});
  // its orders count as left behind from now on, so that they make room for those of the next test (see forward)
  if (!process.env.NO_DB && page.orders) db(`update "ordering$pizzaorder" set placedat = placedat - interval '100 seconds' where ordernumber in (${page.orders.map(number)})`);
  if (token) await page.context().request.post('/xas/', { headers: { 'x-csrf-token': token }, data: { action: 'logout', params: {} } }).catch(() => {}); // a request that was still under way can keep a session alive
  if (!process.env.NO_DB && tokens.size) db(`delete from "system$session" where csrftoken in (${[...tokens].map(t => `'${t.replace(/[^\w-]/g, '')}'`)})`);
}
/** Counts the requests of a page to the runtime, so that a test can wait until all are answered. */
function watch(page) {
  if (page.traffic) return page.traffic;
  const t = page.traffic = { open: new Set(), last: 0, token: '', tokens: new Set() };
  page.on('request', r => {
    if (r.isNavigationRequest() && r.frame() === page.mainFrame()) t.leaving = true;
    if (r.url().includes('/xas/')) { t.open.add(r); t.last = Date.now(); t.token = r.headers()['x-csrf-token'] || t.token; if (t.token) t.tokens.add(t.token); }
  });
  // the old document may send requests until the new one takes over; they are gone with it, and nothing reports their end
  page.on('framenavigated', f => { if (t.leaving && f === page.mainFrame()) { t.leaving = false; t.open.clear(); } });
  for (const end of ['requestfinished', 'requestfailed']) page.on(end, r => { if (t.open.delete(r)) t.last = Date.now(); });
  // the client does not read the body of every answer, and then the browser never calls the request finished
  page.on('response', r => setTimeout(() => { if (t.open.delete(r.request())) t.last = Date.now(); }, 400));
  return t;
}
const test = base.extend({
  page: async ({ page }, use) => { watch(page); await use(page); await signOut(page); },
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
  const t = watch(page), start = Date.now();
  // a click sends its request after up to 150 ms, so the silence is measured from now
  while ((t.open.size || Date.now() - Math.max(t.last, start) < 250) && Date.now() - start < 10_000) await page.waitForTimeout(40);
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
const mine = (page, number) => { (page.orders = page.orders || []).push(number); return number; };
/** Checks out the cart that is there and waits for the confirmation. Returns the order number, such as MX-1050. */
async function order(page, { pickup = false, address = ADDRESS, contact = CONTACT, card, stay = false } = {}) {
  await open(page, 'checkout');
  if (pickup) await page.getByRole('radio', { name: /PICKUP/ }).click();
  await fill(page, pickup ? contact : { ...address, ...contact });
  if (card) await page.getByRole('radio', { name: card }).click();
  await execute(page).click();
  if (stay) { await page.locator('.scr-07 .modal').waitFor(); return mine(page, 'MX-' + db(`select ordernumber from "ordering$pizzaorder" where contactemail = '${contact.email}' order by 1 desc limit 1`)); }
  await page.waitForURL(/confirmation/, { timeout: 20_000 });
  return mine(page, 'MX-' + page.url().match(/(\d+)$/)[1]);
}
/** An email address that no other order has. */
const someone = () => ({ ...CONTACT, email: `guest-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}@example.com` });
/** Pays with a card that fails and waits for the failure. */
async function failPayment(page, options = {}) {
  const number = await order(page, { card: /0002/, stay: true, ...options, contact: options.contact || someone() });
  await page.getByRole('button', { name: /^Retry payment/ }).waitFor({ timeout: 25_000 });
  return number;
}
/** What the log of an order says, oldest line first; also the lines a guest does not see. */
const orderLog = order => db(`select '[' || l.tag || '] ' || l.message from "ordering$logline" l join "ordering$pizzaorder" o on o.id = l."ordering$logline_pizzaorder" where o.ordernumber = ${number(order)} order by l.sequence`).split('\n');
/** The status changes of an order, as FROM -> TO by ACTOR. */
const history = order => db(`select coalesce(h.fromstatus, '') || ' -> ' || h.tostatus from "ordering$statuschange" h join "ordering$pizzaorder" o on o.id = h."ordering$statuschange_pizzaorder" where o.ordernumber = ${number(order)} order by h.sequence`).split('\n');
/** Fields of an order. */
const orderRow = (order, fields) => db(`select ${fields} from "ordering$pizzaorder" where ordernumber = ${number(order)}`);
/** Lines of the log of the server that contain a text. After a reset the order numbers start again, and after a restart the app may run on another database, so older lines do not count. */
const serverLog = text => require('fs').readFileSync(process.env.RUNTIME_LOG || require('path').join(__dirname, '../../.mxcli/runtime.log'), 'utf8').split(/(?=^.*(?:RESET start|Core: Mendix Runtime [\d.]+ \())/m).pop().split('\n').filter(l => l.includes(text));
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
    // only this order and its courier: other tests run beside this one. It stops as soon as the order has the status.
    db(`update "simulation$courier" c set nextstepat = now() at time zone 'utc' from "ordering$pizzaorder" o where o.ordernumber = ${number(order)} and o.status <> '${target}'
          and c.nextstepat > now() at time zone 'utc' and (c."simulation$courier_pizzaorder" = o.id or (c.status = 'RETURNING' and o.status = 'READY_FOR_DISPATCH'));
        update "ordering$pizzaorder" set nextstepat = now() at time zone 'utc' where ordernumber = ${number(order)} and status <> '${target}' and nextstepat > now() at time zone 'utc'`);
    // a full kitchen: the simulated orders ahead, and those that earlier tests left behind, make room
    if (status(order) === 'QUEUED') db(`update "ordering$pizzaorder" set nextstepat = now() at time zone 'utc' where status in ('QUEUED', 'BAKING') and nextstepat > now() at time zone 'utc' and (source = 'SIMULATOR' or placedat < now() at time zone 'utc' - interval '100 seconds')`);
    // no free courier: the trips of simulated customers, and of earlier tests, end early
    if (status(order) === 'READY_FOR_DISPATCH') db(`update "simulation$courier" set nextstepat = now() at time zone 'utc' where nextstepat > now() at time zone 'utc' and "simulation$courier_pizzaorder" in
        (select id from "ordering$pizzaorder" where ordernumber <> ${number(order)} and (source = 'SIMULATOR' or placedat < now() at time zone 'utc' - interval '100 seconds'))`);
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
/** Adds a pizza with these choices through the configurator. */
async function addPizza(page, key, { size, options = [], extras = [], remove = [], quantity = 1 } = {}) {
  const c = await configure(page, key);
  if (size) await c.size(size).click();
  for (const name of options) await c.option(name).click();
  for (const name of extras) await c.extra(name).click();
  for (const name of remove) await c.recipe(name).getByRole('button').click();
  for (let i = 1; i < quantity; i++) await page.locator('.ctabar').getByRole('button', { name: 'Increase quantity' }).click();
  if (quantity > 1) await expect(page.locator('.ctabar .val')).toHaveText(String(quantity));
  await c.commit.click();
  await expect(page).not.toHaveURL(/configure/);
  await settled(page);
}
/** The cart of example A of the specification: $55.50. */
async function exampleA(page) {
  await addPizza(page, 'inferno-payload', { size: 'Large' });
  await addPizza(page, 'binary-bbq', { size: 'Large' });
  await add(page, 'drinks', 'Mate Compiler Tonic', 'Mate Compiler Tonic');
}
/** The cart of example B: $21.49, with GITHUB_STUDENT $18.27. */
async function exampleB(page, code) {
  await add(page, 'pizzas', 'The Root Pizza');
  await add(page, 'sides', 'Garlic Knot Loop');
  if (code) { await openCart(page); await coupon(page, code); }
}
/** Enters a coupon code in the open cart, replacing one that is there. */
async function coupon(page, code) {
  const replace = page.getByRole('button', { name: /^Replace coupon/ });
  if (await replace.count()) await replace.click();
  await page.locator('.coupon input').fill(code);
  await page.getByRole('button', { name: 'Apply coupon' }).click();
  await settled(page);
}
/** The rows of a list of amounts, by their label. */
const amount = (page, label) => page.locator('.sum-row, .sum-total').filter({ hasText: label });
const PHONE = { width: 390, height: 844 }, TABLET = { width: 820, height: 1180 }, DESKTOP = { width: 1440, height: 900 };
/** Puts an order at a share of its present step, such as half way the bake or the route. */
const atShare = (order, share, seconds) => db(`update "ordering$pizzaorder" set stagestartedat = now() at time zone 'utc' - interval '${share * seconds} seconds', nextstepat = now() at time zone 'utc' + interval '${(1 - share) * seconds} seconds' where ordernumber = ${number(order)};
  update "simulation$courier" c set nextstepat = o.nextstepat from "ordering$pizzaorder" o where o.id = c."simulation$courier_pizzaorder" and o.ordernumber = ${number(order)}`);
/** Finds an order on the lookup page; it opens the tracking page. */
async function lookup(page, order, email = 'jordan.lee@example.com') {
  await open(page, 'lookup');
  await page.getByLabel(/^ORDER_NUMBER/).fill(String(order));
  await page.getByLabel(/^CONTACT_EMAIL/).fill(email);
  await page.getByRole('button', { name: 'Find order' }).click();
}
/** Places an order with one pizza and opens its tracking page. */
async function track(page, options = {}) {
  await add(page, 'pizzas', 'Inferno Payload');
  const number = await order(page, { contact: someone(), ...options });
  await open(page, 'order/' + number);
  return number;
}
module.exports = { watch, atShare, lookup, track, someone, failPayment, orderLog, history, orderRow, serverLog, amount, addPizza, exampleA, exampleB, coupon, configure, db, status, forward, cartButton, openCart, toast, sideways, PHONE, TABLET, DESKTOP, signOut, test, expect, open, settled, add, quickAdd, fill, execute, order, ADDRESS, CONTACT };
