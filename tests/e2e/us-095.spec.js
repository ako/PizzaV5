// US-095 Item became unavailable during checkout
const { test, expect, open, add, fill, execute, db, ADDRESS, CONTACT } = require('./lib');

test('an item that runs out during the checkout stops the order', async ({ page }) => {
  await add(page, 'desserts', 'Lava Exception Cake', 'Lava Exception Cake', 'Lava Exception Cake');
  await open(page, 'checkout');
  await fill(page, { ...ADDRESS, ...CONTACT });
  const publish = s => db(`update "catalog$product" set status = '${s}' where name = 'Lava Exception Cake'`);
  const before = db('select count(*) from "ordering$pizzaorder" where source = \'GUEST\'');
  publish('ARCHIVED');
  try {
    await execute(page).click();
    const notice = page.getByRole('alert').filter({ hasText: 'Lava Exception Cake' });
    await expect(notice).toContainText(/no longer available/i);
    expect(db('select count(*) from "ordering$pizzaorder" where source = \'GUEST\'')).toBe(before);
    await notice.getByText('Review the cart').click();
    await expect(page.locator('.drawer .cline')).toHaveClass(/unavail/);
  } finally { publish('PUBLISHED'); }
});
