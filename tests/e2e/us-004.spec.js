// US-004 DEMO MODE banner
const { test, expect, open, PHONE } = require('./lib');

test('every screen shows the banner, without controls', async ({ page }) => {
  for (const path of ['home', 'menu/pizzas', 'configure/root-pizza', 'cart', 'lookup', 'not-found', 'error']) {
    await open(page, path);
    const banner = page.locator('.demo-banner');
    await expect(banner).toContainText(/DEMO MODE \/\/ Payments, kitchen and delivery are simulated\. No real orders, no real charges\./);
    const box = await banner.boundingBox();
    expect([box.y, Math.round(box.height)]).toEqual([0, 32]);
    await expect(banner.locator('a, button, [role="button"]')).toHaveCount(0);
  }
});

test('on a phone the text is short and stays on one line', async ({ page }) => {
  await page.setViewportSize(PHONE);
  await open(page, 'home');
  const banner = page.locator('.demo-banner');
  await expect(banner.locator('.only-phone')).toBeVisible();
  await expect(banner.locator('.hide-phone')).toBeHidden();
  expect(await banner.evaluate(e => [Math.round(e.getBoundingClientRect().height), e.scrollWidth <= e.clientWidth])).toEqual([32, true]);
});
