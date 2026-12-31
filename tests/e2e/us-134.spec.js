// US-134 Invalid tracking link
const { test, expect, open } = require('./lib');

test('an unknown link shows no order', async ({ page }) => {
  await open(page, 'track/00000000000000000000000000000000');
  await expect(page.locator('main')).toContainText('ERROR 404 // DEPLOYMENT_NOT_FOUND');
  await expect(page.locator('main')).toContainText('This tracking link is invalid, or the order no longer exists');
  await page.locator('main').getByText('git log --grep', { exact: true }).last().click();
  await expect(page).toHaveURL(/lookup/);
  await open(page, 'track/not-a-token');
  await page.locator('main').getByText('RETURN_TO_MAIN').click();
  await expect(page).toHaveURL(/home/);
});
