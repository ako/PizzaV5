// US-247 Automatic dispatch and courier trips
const { test, expect, track, forward, orderRow, serverLog, db, ADDRESS } = require('./lib');

test('a courier takes a sealed order to its customer', async ({ page }) => {
  test.setTimeout(80_000);
  const number = await track(page, { address: { ...ADDRESS, zip: '94105' } });
  await forward(number, 'OUT_FOR_DELIVERY');
  expect(orderRow(number, 'distancemiles, round(extract(epoch from nextstepat - stagestartedat))')).toMatch(/^2\.80*\|172$/);
  await forward(number, 'DELIVERED');
  const code = orderRow(number, 'couriercode'), trips = serverLog(`order=${number}`).filter(l => l.includes('COURIER')).map(l => l.match(/COURIER (\S+) (.*) order=/).slice(1).join(' '));
  expect(trips).toEqual([`${code} AVAILABLE -> TO_STORE`, `${code} TO_STORE -> AT_STORE`, `${code} AT_STORE -> DELIVERING`, `${code} DELIVERING -> RETURNING`]);
  const back = db(`select status, round(extract(epoch from nextstepat - now() at time zone 'utc')) from "simulation$courier" where code = '${code}'`).split('|');
  expect(back[0]).toBe('RETURNING'); expect(+back[1]).toBeGreaterThan(160); expect(+back[1]).toBeLessThanOrEqual(172);
});

test('the courier who is off duty stays off duty', async () => {
  expect(db(`select status from "simulation$courier" where code = 'CU-05'`)).toBe('OFF_DUTY');
  expect(serverLog('COURIER CU-05')).toHaveLength(0);
});
