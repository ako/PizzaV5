// US-130 Rollback rejected after baking starts
const { test, expect, track, forward, open } = require('./lib');

test('the reason follows the order', async ({ page }) => {
  test.setTimeout(80_000);
  const number = await track(page), main = page.locator('main'), button = main.getByRole('button', { name: /Rollback order|Cancel order/ });
  for (const [status, text] of [['BAKING', 'in the oven'], ['QA_CHECK', 'in the oven'], ['OUT_FOR_DELIVERY', 'on its way']]) {
    await forward(number, status);
    await expect(main).toContainText(`ROLLBACK REJECTED — your order is already ${text}.`, { timeout: 5_500 });
    await expect(button).toBeDisabled();
  }
  await forward(number, 'DELIVERED');
  await expect(button).toHaveCount(0, { timeout: 5_500 });
});

test('a packed pickup', async ({ page }) => {
  const number = await track(page, { pickup: true });
  await forward(number, 'READY_FOR_PICKUP');
  await expect(page.locator('main')).toContainText('ROLLBACK REJECTED — your order is already packed.', { timeout: 5_500 });
});
