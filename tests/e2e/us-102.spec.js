// US-102 Payment processing sheet
const { test, expect, open, add, order, orderLog, orderRow, someone, status, PHONE } = require('./lib');

test('the sheet stays open until the payment is decided', async ({ page }) => {
  await add(page, 'pizzas', 'Inferno Payload');
  const number = await order(page, { stay: true, contact: someone() });
  const sheet = page.locator('.scr-07 .modal'), started = Date.now();
  await expect(sheet).toContainText(/Charging \$\d+\.\d\d to Visa •••• 4242/);
  await expect(sheet.locator('.progress')).toBeVisible();
  await expect(sheet).toContainText('Handshake with payment gateway (simulated)…');
  await expect(sheet.getByRole('button', { name: /close/i })).toHaveCount(0);
  await page.keyboard.press('Escape');
  await page.mouse.click(10, 10);
  await expect(sheet).toBeVisible();
  await page.waitForURL(/confirmation/, { timeout: 15_000 });
  expect(Date.now() - started).toBeLessThan(9_000);
  const seconds = +orderRow(number, 'extract(epoch from paidat - placedat)');
  expect(seconds).toBeGreaterThan(2.5); expect(seconds).toBeLessThan(5.5);
});

test('the payment goes on when the page is reloaded', async ({ page }) => {
  await page.setViewportSize(PHONE);
  await add(page, 'pizzas', 'Inferno Payload');
  const number = await order(page, { stay: true, contact: someone(), card: /0005/ });
  const box = await page.locator('.scr-07 .modal').boundingBox();
  expect([box.x, Math.round(box.width), Math.round(box.y + box.height)]).toEqual([0, 390, 844]);
  await open(page, 'order/' + number);
  await expect(page.locator('main')).toContainText('Processing payment…');
  await expect(page.locator('main')).toContainText('PAYMENT_FAILED // Payment gateway timed out', { timeout: 20_000 });
  expect(status(number)).toBe('PAYMENT_FAILED');
});
