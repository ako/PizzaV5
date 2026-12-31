// US-063 Change the quantity of a line
const { test, expect, open, add, addPizza, openCart, exampleA, exampleB, coupon, quickAdd, amount, toast, settled } = require('./lib');

test('the totals follow the quantity', async ({ page }) => {
  await exampleA(page);
  await openCart(page);
  const mate = page.locator('.cline').last();
  await mate.getByRole('button', { name: 'Increase quantity' }).click();
  await expect(mate.locator('.price')).toHaveText('$13.50');
  await expect(amount(page, 'Dependencies Subtotal')).toContainText('$60.00');
  await expect(page.locator('.cline').first().getByRole('button', { name: 'Decrease quantity' })).toBeDisabled();
});

test('a coupon that loses its minimum says so at once', async ({ page }) => {
  await add(page, 'pizzas', 'The Root Pizza', 'The Root Pizza');
  await openCart(page);
  await coupon(page, 'GITHUB_STUDENT');
  await expect(page.locator('.coupon')).toContainText('VALIDATED');
  await page.getByRole('button', { name: 'Decrease quantity' }).click();
  await expect(page.locator('.coupon')).toContainText('NOT_APPLIED');
  await expect(page.locator('.coupon')).toContainText('Add $5.01 more to use GITHUB_STUDENT');
});

test('ten per line and thirty per manifest is the maximum', async ({ page }) => {
  test.setTimeout(60_000);
  await addPizza(page, 'root-pizza', { quantity: 10 });
  await addPizza(page, 'sql-supreme', { quantity: 10 });
  await addPizza(page, 'binary-bbq', { quantity: 9 });
  await openCart(page);
  const plus = page.getByRole('button', { name: 'Increase quantity' });
  await expect(plus.nth(0)).toBeDisabled();
  await expect(plus.nth(0)).toHaveAttribute('title', 'The maximum per line is 10.');
  await page.keyboard.press('Escape');
  await quickAdd(page, 'Boolean Pepperoni').click();
  await expect(page.locator('.app-header .count-bubble')).toHaveText('30');
  await quickAdd(page, 'Boolean Pepperoni').click();
  await expect(toast(page, 'at most 30 items')).toBeVisible();
  await openCart(page);
  await expect(plus.nth(3)).toBeDisabled();
  await expect(plus.nth(3)).toHaveAttribute('title', /at most 30 items/);
  await open(page, 'configure/low-mem-garden');
  await page.getByRole('button', { name: 'Add to cart' }).click();
  await expect(toast(page, 'at most 30 items')).toBeVisible();
  await open(page, 'menu/drinks');
  await page.getByRole('button', { name: /^Details, allergens and nutrition of Cola/ }).click();
  await page.locator('.modal').getByRole('button', { name: 'Add to cart' }).click();
  await expect(toast(page, 'at most 30 items').first()).toBeVisible();
  await expect(page.locator('.app-header .count-bubble')).toHaveText('30');
});
