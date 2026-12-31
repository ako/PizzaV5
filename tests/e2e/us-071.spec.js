// US-071 Unavailable lines in the cart
const { test, expect, open, add, addPizza, openCart, db } = require('./lib');
test.describe.configure({ mode: 'serial' });

test('a product that is no longer published blocks the checkout until it is removed', async ({ page }) => {
  await add(page, 'desserts', 'Lava Exception Cake');
  await add(page, 'drinks', 'Mate Compiler Tonic');
  const publish = s => db(`update "catalog$product" set status = '${s}' where name = 'Lava Exception Cake'`);
  publish('ARCHIVED');
  try {
    await open(page, 'home'); await openCart(page);
    const line = page.locator('.cline').first();
    await expect(line).toContainText('404: OUT_OF_STOCK');
    await expect(line).toContainText(/no longer available/i);
    await expect(line.getByRole('button', { name: /^Remove/ })).toBeVisible();
    const go = page.getByRole('button', { name: /^Go to checkout/ });
    await expect(go).toBeDisabled();
    await expect(page.locator('.drawer')).toContainText('Remove unavailable items from your manifest first.');
  } finally { publish('PUBLISHED'); }
});

test('a pizza whose cheese ran out can be edited', async ({ page }) => {
  await addPizza(page, 'root-pizza', { options: ['buffalo_mozzarella'] });
  const stock = s => db(`update "catalog$ingredient" set isinstock = ${s} where code = 'buffalo_mozzarella'`);
  stock(false);
  try {
    await open(page, 'home'); await openCart(page);
    const line = page.locator('.cline').first();
    await expect(line).toHaveClass(/unavail/);
    await expect(line.getByRole('link', { name: /^Edit/ })).toBeVisible();
    await expect(page.getByRole('button', { name: /^Go to checkout/ })).toBeDisabled();
  } finally { stock(true); }
});
