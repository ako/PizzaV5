// A guest finds a pizza, builds their own version, pays with a coupon and follows the courier to the door.
const { test, expect, open, addPizza, quickAdd, openCart, coupon, fill, execute, forward, status, someone, lookup, signOut, ADDRESS } = require('./lib');

test('from the home page to the receipt', async ({ page, browser }) => {
  test.setTimeout(120_000);
  const contact = someone();
  await open(page, 'home');
  await page.getByRole('link', { name: './menu.ts' }).first().click();
  await expect(page.locator('main')).toContainText('Build Your Instance');
  await addPizza(page, 'boolean-pepperoni', { size: /^Large/ });
  await open(page, 'menu/drinks');
  await quickAdd(page, 'Mate Compiler Tonic').click();
  await openCart(page);
  await expect(page.locator('.drawer .cline')).toHaveCount(2);
  await coupon(page, 'GITHUB_STUDENT');
  await expect(page.locator('.drawer')).toContainText('GITHUB_STUDENT');
  await open(page, 'checkout');
  await fill(page, { ...ADDRESS, ...contact });
  await execute(page).click();
  await page.waitForURL(/confirmation/, { timeout: 20_000 });
  const number = 'MX-' + page.url().match(/(\d+)$/)[1];
  await page.getByRole('link', { name: 'Track this order' }).click();
  const main = page.locator('main');
  await expect(main).toContainText(number);
  await forward(number, 'OUT_FOR_DELIVERY');
  await expect(main).toContainText('Courier on the way', { timeout: 6_000 });
  await forward(number, 'DELIVERED');
  await expect(main).toContainText('Enjoy your build!', { timeout: 6_000 });
  await main.getByText('View receipt').click();
  await expect(main).toContainText('GITHUB_STUDENT');
  expect(status(number)).toBe('DELIVERED');
  // later, on another computer
  const other = await (await browser.newContext()).newPage();
  await lookup(other, number, contact.email);
  await expect(other).toHaveURL(new RegExp('order/' + number));
  await signOut(other);
});
