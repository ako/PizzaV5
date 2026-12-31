// US-273 Housekeeping of old simulated orders
const { test, expect, db } = require('./lib');
const run = async () => { db(`update "simulation$worldstate" set nexthousekeepingat = now() at time zone 'utc'`); await expect.poll(() => db(`select nexthousekeepingat > now() at time zone 'utc' + interval '5 minutes' from "simulation$worldstate"`), { timeout: 5_000 }).toBe('t'); };
const events = () => +db(`select count(*) from "simulation$simulationevent" where eventtype = 'HOUSEKEEPING'`);

test('finished simulated orders go after a day, guest orders never', async () => {
  const [number, id] = db(`select ordernumber, id from "ordering$pizzaorder" where source = 'SIMULATOR' and status = 'DELIVERED' order by 1 limit 1`).split('|');
  await run();
  db(`update "ordering$pizzaorder" set completedat = now() at time zone 'utc' - interval '25 hours' where ordernumber = ${number}`);
  const guests = db(`select count(*) from "ordering$pizzaorder" where source = 'GUEST'`), before = events();
  await run();
  await expect.poll(() => db(`select count(*) from "ordering$pizzaorder" where ordernumber = ${number}`)).toBe('0');
  for (const part of ['orderline', 'logline', 'statuschange', 'paymentattempt']) expect(db(`select count(*) from "ordering$${part}" where "ordering$${part}_pizzaorder" = ${id}`)).toBe('0');
  expect(db(`select count(*) from "ordering$pizzaorder" where source = 'GUEST'`)).toBe(guests);
  expect(events()).toBe(before + 1);
  await run();
  expect(events()).toBe(before + 1);
});
