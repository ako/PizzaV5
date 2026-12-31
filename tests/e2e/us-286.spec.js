// US-286 Session expiry
const { test, expect, open, add, order, someone, orderRow, cartButton, signOut } = require('./lib');

test('a guest who comes back reads that the cart is gone', async ({ page }) => {
  await add(page, 'pizzas', 'Inferno Payload');
  const number = await order(page, { contact: someone() }), token = orderRow(number, 'trackingtoken'), lost = page.locator('.toast.lost-cart');
  await add(page, 'pizzas', 'Inferno Payload');
  await open(page, 'home');
  await expect(lost).toHaveCount(0);
  await signOut(page); // the session ends
  await open(page, 'home');
  await expect(lost).toContainText('Your session expired, so your manifest is empty again.');
  await expect(cartButton(page).locator('.count-bubble')).toHaveCount(0);
  await open(page, 'menu/pizzas');
  await expect(lost).toHaveCount(0);
  await open(page, 'track/' + token);
  await expect(page.locator('main')).toContainText(number);
});
