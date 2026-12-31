// US-272 Simulated pickup arrival
const { test, expect, track, forward, orderRow, serverLog, db } = require('./lib');

test('the customer collects the order after ninety seconds', async ({ page }) => {
  test.setTimeout(80_000);
  const number = await track(page, { pickup: true });
  await forward(number, 'READY_FOR_PICKUP');
  expect(+orderRow(number, 'round(extract(epoch from nextstepat - stagestartedat))')).toBe(90);
  await expect(page.locator('main')).toContainText('READY_TO_PULL');
  await expect(page.locator('main').getByRole('button', { name: /picked up|collect/i })).toHaveCount(0);
  await forward(number, 'PICKED_UP');
  await expect(page.locator('main')).toContainText(/Picked up at \d\d:\d\d/, { timeout: 5_500 });
  expect(serverLog(`ORDER ${number} READY_FOR_PICKUP -> PICKED_UP by sim/pickup`)).toHaveLength(1);
  expect(db(`select count(*) from "simulation$simulationevent" where eventtype = 'PICKUP_COMPLETED' and message like '${number} %' and occurredat > (select lastresetat from "simulation$worldstate")`)).toBe('1');
});
