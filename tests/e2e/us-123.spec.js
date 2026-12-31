// US-123 Live order log (bash — track.log)
const { test, expect, track, forward, lookup } = require('./lib');

test('the log grows with the order', async ({ page }) => {
  const number = await track(page), log = page.getByRole('region', { name: 'Order log' });
  await expect(log).toContainText('bash — track.log');
  await expect(log.locator('.log-line').first()).toHaveText(/^\s*\[?\d\d:\d\d:\d\d\]?\s*\[INIT\]/);
  await forward(number, 'BAKING');
  await expect(log).toContainText(/\[OVEN\]\s*Entered OVEN_0\d at (850|780)°F\. Bake timer 01:30\./, { timeout: 5_500 });
  for (const text of ['Payment confirmed. TxID txn_sim_', 'Order queued at position']) await expect(log).toContainText(text);
  const box = log.locator('.logbox'), rest = () => box.evaluate(e => e.scrollHeight - e.clientHeight - e.scrollTop);
  await expect.poll(rest).toBeLessThan(4);
  await box.evaluate(e => { e.style.height = '60px'; e.scrollTop = 0; e.dispatchEvent(new Event('scroll')); });
  await forward(number, 'QA_CHECK');
  await expect(log).toContainText('Quality check started.', { timeout: 5_500 });
  expect(await box.evaluate(e => e.scrollTop)).toBe(0);
});

test('internal lines stay internal', async ({ page }) => {
  await lookup(page, 'MX-1025');
  const log = page.getByRole('region', { name: 'Order log' });
  await expect(log).toContainText('Order cancelled by the store. Refund issued.');
  await expect(log).not.toContainText('[OPS]');
  await expect(log).not.toContainText('confirmed by phone');
});
