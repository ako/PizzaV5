// US-133 Look up an order by number and email
const { test, expect, open, lookup } = require('./lib');

test('the number may be written in three ways', async ({ page }) => {
  for (const text of ['MX-1014', 'mx-1014 ', '1014']) {
    await lookup(page, text, ' Jordan.Lee@example.com');
    await expect(page).toHaveURL(/order\/MX-1014/);
    await expect(page.locator('main')).toContainText('DEPLOYMENT_STATUS');
  }
});

test('one message for every mistake', async ({ page }) => {
  const alert = page.locator('main').getByRole('alert');
  await lookup(page, 'MX-1014', 'someone@example.com');
  await expect(alert).toBeVisible();
  const first = await alert.textContent();
  expect(first).toMatch(/order number and email/i);
  await lookup(page, 'MX-999999', 'someone@example.com');
  await expect(alert).toHaveText(first);
  await open(page, 'lookup');
  await page.getByRole('button', { name: 'Find order' }).click();
  await expect(page.locator('main')).toContainText('ORDER_NUMBER is required');
  await expect(page.locator('main')).toContainText('CONTACT_EMAIL is required');
});
