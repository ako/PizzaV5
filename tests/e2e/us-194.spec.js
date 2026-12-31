// US-194 Automatic kitchen run by the simulator
const { test, expect, track, forward, open, orderRow, history, orderLog, serverLog, db } = require('./lib');
const planned = number => +orderRow(number, 'round(extract(epoch from nextstepat - stagestartedat))');

test('the kitchen bakes and checks an order by itself', async ({ page }) => {
  test.setTimeout(80_000);
  const number = await track(page, { pickup: true }), main = page.locator('main');
  expect(planned(number)).toBe(20);
  await expect(main).toContainText(/position \d+/i);
  await forward(number, 'BAKING');
  expect(planned(number)).toBe(90);
  await expect(main).toContainText(/OVEN_0\d::/, { timeout: 5_500 });
  expect(orderLog(number).join('\n')).toMatch(/\[OVEN\] Entered (OVEN_01 at 850|OVEN_02 at 780)°F\. Bake timer 01:30\./);
  await forward(number, 'QA_CHECK');
  expect(planned(number)).toBe(30);
  await forward(number, 'READY_FOR_PICKUP');
  expect(history(number)).toEqual(['PAYMENT_PENDING -> QUEUED', 'QUEUED -> BAKING', 'BAKING -> QA_CHECK', 'QA_CHECK -> READY_FOR_PICKUP']);
  for (const step of ['QUEUED -> BAKING', 'BAKING -> QA_CHECK', 'QA_CHECK -> READY_FOR_PICKUP']) expect(serverLog(`ORDER ${number} ${step} by sim/kitchen-auto`)).toHaveLength(1);
});

test('no order ever failed its quality check, and the load counts the slots', async ({ page }) => {
  expect(db(`select count(*) from "ordering$statuschange" where fromstatus = 'QA_CHECK' and tostatus = 'QUEUED'`)).toBe('0');
  await open(page, 'home');
  const load = page.getByRole('group').filter({ hasText: 'KITCHEN_LOAD' });
  await expect(load).toContainText(/\d\s*\/\s*6\s*·\s*\d+%/);
  const [used] = (await load.innerText()).match(/(\d)\s*\/\s*6/).slice(1).map(Number);
  expect(Math.abs(used - +db(`select count(*) from "ordering$pizzaorder" where status = 'BAKING'`))).toBeLessThanOrEqual(1);
});
