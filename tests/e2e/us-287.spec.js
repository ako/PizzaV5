// US-287 Connection lost or refresh failure
const { test, expect, track, status, toast, open, db } = require('./lib');

test('the banner comes and goes with the connection', async ({ page, context }) => {
  test.setTimeout(80_000);
  const number = await track(page), banner = page.locator('.conn-banner');
  await context.setOffline(true);
  await expect(banner).toContainText('CONNECTION_LOST // Live updates paused. Reconnecting…', { timeout: 14_000 });
  expect((await banner.boundingBox()).y).toBeLessThan((await page.locator('.app-header').boundingBox()).y);
  await page.locator('main').getByRole('button', { name: 'Cancel order' }).click();
  await page.getByRole('alertdialog').getByRole('button', { name: 'Cancel order' }).click();
  await expect(page.locator('.toast.offline')).toContainText('The action could not be sent');
  expect(status(number)).not.toBe('CANCELLED');
  await context.setOffline(false);
  await expect(toast(page, 'Connection restored. Live updates resumed.')).toBeVisible({ timeout: 8_000 });
  await expect(banner).toHaveCount(0);
  await page.waitForTimeout(3_000);
  expect(status(number)).not.toBe('CANCELLED');
});
