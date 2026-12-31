// US-029 Item info for sides, drinks and desserts
const { test, expect, open, openCart, toast } = require('./lib');
const details = (page, name) => page.getByRole('button', { name: new RegExp('^Details, allergens and nutrition of ' + name) });

test('the info shows everything about a side', async ({ page }) => {
  await open(page, 'menu/sides');
  await page.locator('.pcard').filter({ hasText: 'Hot Wings Webhook' }).locator('h3').click();
  const modal = page.locator('.modal');
  for (const text of ['Hot Wings Webhook', 'Chicken wings, Calabrian chili glaze', 'hot-wings-webhook', '8 wings + blue cheese dip + celery', '$11.95', '760 kcal', 'MEDIUM', 'Milk', 'Eggs', 'Celery', 'cross-contact'])
    await expect(modal).toContainText(new RegExp(text.replace(/[+$.]/g, '\\$&'), 'i'));
  await page.keyboard.press('Escape');
  await expect(modal).toHaveCount(0);
});

test('a quantity from 1 to 10 can be added', async ({ page }) => {
  await open(page, 'menu/drinks');
  await details(page, 'Mate').click();
  const modal = page.locator('.modal'), minus = modal.getByRole('button', { name: 'Decrease quantity' }), plus = modal.getByRole('button', { name: 'Increase quantity' });
  await expect(modal).toContainText('150 mg');
  await expect(modal).toContainText('<Vegan />');
  await expect(minus).toBeDisabled();
  for (let i = 0; i < 9; i++) await plus.click();
  await expect(modal.locator('.val')).toHaveText('10');
  await expect(plus).toBeDisabled();
  for (let i = 0; i < 8; i++) await minus.click();
  await modal.getByRole('button', { name: 'Add to cart' }).click();
  await expect(modal).toHaveCount(0);
  await expect(toast(page, 'Mate Compiler Tonic')).toBeVisible();
  await openCart(page);
  await expect(page.locator('.cline .price')).toHaveText('$9.00');
});

test('close button, Escape and backdrop close it, and the focus returns', async ({ page }) => {
  await open(page, 'menu/desserts');
  const opener = details(page, 'Tiramisu'), modal = page.locator('.modal');
  for (const close of [() => modal.getByRole('button', { name: 'Close item details' }).click(), () => page.keyboard.press('Escape'), () => page.locator('.scrim').click({ position: { x: 5, y: 5 } })]) {
    await opener.click();
    await expect(modal).toContainText('404: OUT_OF_STOCK');
    await expect(modal.getByRole('button', { name: 'SOLD_OUT' })).toBeDisabled();
    await close();
    await expect(modal).toHaveCount(0);
    await expect(opener).toBeFocused();
  }
});
