// US-265 Order traffic generator
const { test, expect, open, lookup, serverLog, db } = require('./lib');
const last = () => +db(`select max(ordernumber) from "ordering$pizzaorder"`);
const due = () => db(`update "simulation$worldstate" set nextspawnat = now() at time zone 'utc'`);
const openOrders = () => +db(`select count(*) from "ordering$pizzaorder" where source = 'SIMULATOR' and status not in ('DELIVERED', 'PICKED_UP', 'CANCELLED')`);

test('simulated customers order until eight orders are open', async ({ page }) => {
  test.setTimeout(80_000);
  const first = last();
  for (let i = 0; i < 12 && openOrders() < 8; i++) { const n = last(); due(); if (openOrders() < 8) await expect.poll(last, { timeout: 5_000 }).toBeGreaterThan(n); }
  expect(openOrders()).toBe(8);
  const wait = +db(`select extract(epoch from nextspawnat - now() at time zone 'utc') from "simulation$worldstate"`);
  expect(wait).toBeGreaterThan(85); expect(wait).toBeLessThanOrEqual(144);
  const full = last(); due();
  await page.waitForTimeout(4_000);
  if (openOrders() === 8) expect(last()).toBe(full);
  const spawned = serverLog('SPAWN MX-').map(l => l.slice(l.indexOf('SPAWN'))).filter(l => +l.match(/MX-(\d+)/)[1] > first);
  expect(spawned.length).toBeGreaterThan(0);
  for (const line of spawned) expect(line).toMatch(/^SPAWN MX-\d+ (DELIVERY 94\d{3}|PICKUP COUNTER) items=\d+\s*$/);
  // the last one: valid, and nobody's to open
  expect(db(`select source, contactemail like '%@example.%', total = subtotal - discount + deliveryfee + tax + tip from "ordering$pizzaorder" where ordernumber = ${full}`)).toBe('SIMULATOR|t|t');
  const lines = +db(`select count(*) from "ordering$orderline" l join "ordering$pizzaorder" o on o.id = l."ordering$orderline_pizzaorder" where o.ordernumber = ${full}`);
  expect(lines).toBeGreaterThanOrEqual(1); expect(lines).toBeLessThanOrEqual(4);
  expect(db(`select count(*) from "ordering$orderline" l join "ordering$pizzaorder" o on o.id = l."ordering$orderline_pizzaorder" where o.source = 'SIMULATOR' and l.productname ilike '%tiramisu%'`)).toBe('0');
  await lookup(page, full, db(`select contactemail from "ordering$pizzaorder" where ordernumber = ${full}`));
  await expect(page.locator('main').getByRole('alert')).toContainText('No order matches');
  await open(page, 'order/MX-' + full);
  await expect(page.getByText('CRUST_NOT_FOUND', { exact: true })).toBeVisible();
});
