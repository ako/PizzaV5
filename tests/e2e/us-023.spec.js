// US-023 Live demo KPIs on the home page
const { test, expect, open, db } = require('./lib');
const day = `(now() at time zone 'America/Los_Angeles')::date`, local = c => `(${c} at time zone 'utc' at time zone 'America/Los_Angeles')::date`;

test('four figures come from the live data', async ({ page }) => {
  const received = [];
  page.on('response', async r => { if (/xas/.test(r.url())) received.push(await r.text().catch(() => '')); });
  await open(page, 'home');
  const tiles = page.locator('.kpi');
  await expect(tiles.locator('.lbl')).toHaveText(['DEPLOYED_TODAY', 'AVG_PIPELINE_TIME', 'KITCHEN_LOAD', 'COURIERS_ON_DUTY']);
  await expect(tiles.nth(3).locator('.v')).toHaveText('4');
  const near = async (tile, sql) => expect.poll(async () => (await tiles.nth(tile).locator('.v').innerText()).replace(/\s+/g, ' ') === db(sql), { timeout: 20_000, intervals: [300] }).toBe(true);
  await near(0, `select count(*) from "ordering$pizzaorder" where status in ('DELIVERED','PICKED_UP') and ${local('completedat')} = ${day}`);
  await near(1, `select coalesce(to_char(make_interval(secs => floor(avg(extract(epoch from completedat - paidat)) + 0.5)), 'MI:SS'), '—') from "ordering$pizzaorder" where status in ('DELIVERED','PICKED_UP') and ${local('completedat')} = ${day}`);
  const load = await tiles.nth(2).locator('.v').innerText();
  expect(load.replace(/\s+/g, ' ')).toMatch(/^\d\/6 ?·? ?\d+%$/);
  const [, busy, percent] = load.match(/^(\d)\/6\D*(\d+)%/);
  expect(+percent).toBe(Math.round(busy / 6 * 100));
  await expect(tiles.nth(2).getByText('HEAVY')).toHaveCount(+percent >= 85 ? 1 : 0);
  for (const leak of ['@example', '"ContactName":{"readonly":true,"value":"', 'Ordering.PizzaOrder', 'Simulation.']) expect(received.filter(t => t.includes(leak)).map(t => t.slice(Math.max(0, t.indexOf(leak) - 150), t.indexOf(leak) + 80))).toEqual([]);
});

test('a finished order is counted within ten seconds, without a reload', async ({ page }) => {
  await open(page, 'home');
  const value = page.locator('.kpi .v').first(), before = +await value.innerText();
  db(`update "ordering$pizzaorder" set nextstepat = now() at time zone 'utc' where ordernumber = (select ordernumber from "ordering$pizzaorder" where status in ('OUT_FOR_DELIVERY','READY_FOR_PICKUP') and source <> 'GUEST' order by nextstepat limit 1);
      update "simulation$courier" set nextstepat = now() at time zone 'utc' where status = 'DELIVERING'`);
  await expect.poll(async () => +await value.innerText(), { timeout: 25_000 }).toBeGreaterThan(before);
});
