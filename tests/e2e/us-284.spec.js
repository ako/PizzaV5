// US-284 Field validation messages
const { test, expect, open, add, execute, settled, db } = require('./lib');

test('messages name their field, are listed and disappear', async ({ page }) => {
  await add(page, 'pizzas', 'Inferno Payload');
  await open(page, 'checkout');
  const orders = db(`select count(*) from "ordering$pizzaorder" where source = 'GUEST'`), line1 = page.getByLabel(/^ADDRESS_LINE_1/);
  await line1.fill('   ');
  await execute(page).click();
  await settled(page);
  const field = page.locator('.field.invalid').first();
  await expect(field).toContainText('ADDRESS_LINE_1 is required');
  await expect(line1).toHaveAttribute('aria-invalid', 'true');
  await expect(page.locator('#' + await line1.getAttribute('aria-describedby'))).toContainText('ADDRESS_LINE_1 is required');
  await expect(line1).toBeFocused();
  const summary = page.locator('.notice.error[role="alert"]');
  await expect(summary).toBeVisible();
  await summary.locator('[data-focus="email"]').click();
  await expect(page.getByLabel(/^CONTACT_EMAIL/)).toBeFocused();
  await line1.fill('500 Howard Street');
  await page.keyboard.press('Tab');
  await expect(page.locator('main')).not.toContainText('ADDRESS_LINE_1 is required');
  expect(db(`select count(*) from "ordering$pizzaorder" where source = 'GUEST'`)).toBe(orders);
});
