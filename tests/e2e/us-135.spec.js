// US-135 ./track.log navigation target
const { test, expect, open, lookup, PHONE } = require('./lib');

test('track.log opens the last order, or the lookup', async ({ page }) => {
  await open(page, 'home');
  await page.getByRole('link', { name: './track.log' }).first().click();
  await expect(page).toHaveURL(/lookup/);
  await lookup(page, 1014);
  await expect(page).toHaveURL(/order\/MX-1014/);
  await lookup(page, 1025);
  await expect(page).toHaveURL(/order\/MX-1025/);
  await open(page, 'home');
  await page.getByRole('link', { name: './track.log' }).first().click();
  await expect(page).toHaveURL(/order\/MX-1025/);
  await page.setViewportSize(PHONE);
  await open(page, 'home');
  await page.getByRole('link', { name: /Trace/ }).click();
  await expect(page).toHaveURL(/order\/MX-1025/);
});
