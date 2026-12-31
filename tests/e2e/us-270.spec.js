// US-270 Reset the demo
const { test, expect, open, add, order, someone, orderRow, serverLog, cartButton, toast, db } = require('./lib');

test('the scheduled reset restores the demo and tells who has a screen open', async ({ page }) => {
  await add(page, 'pizzas', 'Inferno Payload');
  const number = await order(page, { contact: someone() }), token = orderRow(number, 'trackingtoken');
  await add(page, 'pizzas', 'Inferno Payload');
  await open(page, 'home');
  db(`update "simulation$worldstate" set nextresetat = now() at time zone 'utc'`); // four in the morning
  await expect(toast(page, 'The demo data was reset by the system.')).toBeVisible({ timeout: 25_000 });
  await expect(cartButton(page).locator('.count-bubble')).toHaveCount(0);
  expect(serverLog('RESET start by scheduled').length).toBeGreaterThan(0);
  const ends = serverLog('RESET end');
  expect(ends).toHaveLength(1);
  expect(+ends.pop().match(/orders=\d+ duration=(\d+)s/)[1]).toBeLessThanOrEqual(60);
  expect(db(`select count(*) from "catalog$product" where status = 'PUBLISHED'`)).toBe('25');
  expect(db(`select lastresetby, to_char(nextresetat at time zone 'utc' at time zone 'America/Los_Angeles', 'HH24:MI') from "simulation$worldstate"`)).toBe('scheduled|04:00');
  expect(db(`select string_agg(code || ' ' || (status = 'OFF_DUTY'), ',' order by code) from "simulation$courier"`)).toBe('CU-01 false,CU-02 false,CU-03 false,CU-04 false,CU-05 true');
  expect(db(`select count(*) from "simulation$oven" where not isonline`)).toBe('0');
  expect(db(`select count(*) from "simulation$simulationevent" where eventtype = 'RESET'`)).not.toBe('0');
  await open(page, 'track/' + token);
  await expect(page.locator('main')).toContainText('ERROR 404 // DEPLOYMENT_NOT_FOUND');
  const seed = +db(`select max(ordernumber) from "ordering$pizzaorder"`);
  await add(page, 'pizzas', 'Inferno Payload');
  const next = +(await order(page, { contact: someone() })).slice(3);
  expect(next).toBeGreaterThan(seed); expect(next).toBeLessThan(seed + 4);
});
