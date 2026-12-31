// US-127 Courier and oven information
const { test, expect, track, forward, open } = require('./lib');

test('the oven and the courier are named', async ({ page }) => {
  test.setTimeout(80_000);
  const number = await track(page), main = page.locator('main');
  await forward(number, 'BAKING');
  await expect(main).toContainText(/OVEN_0\d::[A-Z]+/, { timeout: 5_500 });
  await forward(number, 'OUT_FOR_DELIVERY');
  await expect(main.locator('.courier .strong')).toHaveText(/^\w+ \/\/ [\w-]+ · (SCOOTER|CAR|E-BIKE|BIKE)$/i, { timeout: 5_500 });
  for (const word of [/call/i, /chat/i, /pull courier/i]) await expect(main.getByRole('button', { name: word })).toHaveCount(0);
  await expect(main.locator('a[href^="tel:"]')).toHaveCount(0);
});
