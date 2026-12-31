// US-124 Automatic refresh
const { test, expect, track, forward } = require('./lib');

test('every stage is shown without a reload', async ({ page }) => {
  test.setTimeout(80_000);
  const number = await track(page);
  await page.evaluate(() => { window.sameDocument = true; });
  for (const [status, label, badge = status] of [['BAKING', 'BAKING'], ['QA_CHECK', 'QA_CHECK'], ['OUT_FOR_DELIVERY', 'DISPATCH', 'IN_TRANSIT']]) {
    await forward(number, status);
    await expect(page.locator('.pipe-step[aria-current="step"]')).toContainText(label, { timeout: 5_500 });
    await expect(page.locator('main .badge').first()).toContainText(badge);
  }
  await forward(number, 'DELIVERED');
  await expect(page.locator('main')).toContainText('DEPLOYED //', { timeout: 5_500 });
  expect(await page.evaluate(() => window.sameDocument)).toBe(true);
});
