// US-167 Print the receipt
const { test, expect, lookup } = require('./lib');

test('the printed receipt has no navigation and says what it is', async ({ page }) => {
  await page.addInitScript(() => { window.print = () => { window.printed = true; }; });
  await lookup(page, 1014);
  await page.locator('main').getByText('View receipt').click();
  await page.getByRole('button', { name: 'Print receipt' }).click();
  expect(await page.evaluate(() => window.printed)).toBe(true);
  await page.emulateMedia({ media: 'print' });
  for (const gone of ['.app-header', '.sidebar', '.demo-banner, .banner', '.no-print']) for (const e of await page.locator(gone).all()) await expect(e).toBeHidden();
  await expect(page.getByText('No real payment was taken. Not a tax invoice.')).toBeVisible();
  for (const text of ['2140 Folsom Street', 'MX-1014', 'TOTAL']) await expect(page.locator('main')).toContainText(text);
});
