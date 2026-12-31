// US-271 Live log lines for every step
const { test, expect, track, forward, orderRow, orderLog, serverLog, db, ADDRESS, CONTACT } = require('./lib');

test('every step writes its lines, with real values', async ({ page }) => {
  test.setTimeout(80_000);
  const number = await track(page), hash = orderRow(number, 'commithash').replace('#', '');
  await forward(number, 'DELIVERED');
  const log = orderLog(number).join('\n');
  for (const line of [`[INIT] Order ${number} staged. Commit #${hash} signed.`, '[PAYMENT] Handshake with payment gateway (simulated)…', '[KITCHEN] Dough stretched, toppings injected.', '[QA] Quality check started.', '[ROUTER] Waiting for courier…', '[DEPLOY] Delivered. Enjoy your build!']) expect(log).toContain(line);
  expect(log).toMatch(/\[OVEN\] Pulled from OVEN_0\d after \d\d:\d\d\./);
  expect(log).toContain(orderRow(number, 'courierhandle'));
  await expect(page.locator('main .logbox')).toContainText('Delivered. Enjoy your build!', { timeout: 6_000 });
  await expect(page.locator('main .logbox')).not.toContainText('checks=slices:ok');
  const steps = serverLog(`ORDER ${number} `);
  expect(steps.map(l => l.match(/ORDER \S+ (\S+ -> \S+) by \S+/)[1])).toEqual(['PAYMENT_PENDING -> QUEUED', 'QUEUED -> BAKING', 'BAKING -> QA_CHECK', 'QA_CHECK -> READY_FOR_DISPATCH', 'READY_FOR_DISPATCH -> OUT_FOR_DELIVERY', 'OUT_FOR_DELIVERY -> DELIVERED']);
  for (const step of steps) expect(step).toContain('INFO - Simulation:');
  const all = serverLog('').join('\n');
  for (const secret of [orderRow(number, 'trackingtoken'), orderRow(number, 'contactemail'), orderRow(number, 'line1'), orderRow(number, 'contactphone')]) expect(all).not.toContain(secret);
});
