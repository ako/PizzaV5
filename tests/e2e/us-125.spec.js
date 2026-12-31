// US-125 ETA countdown
const { test, expect, track, forward, atShare, open, ADDRESS, db } = require('./lib');
const seconds = async l => { const [m, s] = (await l.innerText()).split(':').map(Number); return 60 * m + s; };

test('the countdown runs, and half way the route it says 01:26', async ({ page }) => {
  test.setTimeout(80_000);
  const number = await track(page, { address: { ...ADDRESS, zip: '94105' } }), main = page.locator('main'), clock = main.locator('[data-countdown]');
  await expect(main).toContainText('ESTIMATED_ETA');
  await expect(main).toContainText(/~\d\d:\d\d/);
  const first = await seconds(clock);
  await page.waitForTimeout(2_000);
  const passed = first - await seconds(clock);
  expect(passed).toBeGreaterThanOrEqual(1); expect(passed).toBeLessThanOrEqual(7);
  await forward(number, 'OUT_FOR_DELIVERY');
  atShare(number, 0.5, 172);
  await open(page, 'order/' + number);
  const left = await seconds(clock);
  expect(left).toBeGreaterThanOrEqual(82); expect(left).toBeLessThanOrEqual(88);
  await expect(main).toContainText('1.4 mi');
  await forward(number, 'DELIVERED');
  await expect(main).toContainText(/DEPLOYED \/\/ Delivered at \d\d:\d\d\. Enjoy your build!/, { timeout: 5_500 });
  await expect(clock).toHaveCount(0);
});

test('a pickup says when it is ready', async ({ page }) => {
  await track(page, { pickup: true });
  await expect(page.locator('main')).toContainText(/READY_AT\s*~\d\d:\d\d/);
});
