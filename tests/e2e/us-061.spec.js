// US-061 Review the cart (MANIFEST.LOCK)
const { test, expect, open, openCart, exampleA, addPizza, amount, PHONE } = require('./lib');

test('the drawer shows the lines of example A', async ({ page }) => {
  await exampleA(page);
  await page.locator('.search-row input').fill('mate');
  await expect(page.locator('.pcard')).toHaveCount(1);
  await openCart(page);
  const drawer = page.getByRole('dialog', { name: /MANIFEST\.LOCK/ });
  expect((await drawer.boundingBox()).width).toBe(480);
  await expect(drawer).toContainText('4 DEPENDENCIES INSTALLED');
  const lines = page.locator('.cline');
  await expect(lines.locator('.amt .price')).toHaveText(['$22.50', '$24.00', '$9.00']);
  await expect(amount(page, 'Dependencies Subtotal')).toContainText('$55.50');
  await expect(lines.first()).toContainText('Diavola'); await expect(lines.first()).toContainText('Large 14"'); await expect(lines.first()).toContainText('$22.50/unit');
  await expect(lines.first().getByRole('link', { name: 'Edit Inferno Payload' })).toBeVisible();
  await expect(lines.last().getByRole('link', { name: /^Edit/ })).toHaveCount(0);
  await expect(lines.last().getByRole('button', { name: /^Remove/ })).toContainText('rm');
  for (const close of [() => page.getByRole('button', { name: 'Close cart' }).click(), () => page.keyboard.press('Escape'), () => page.locator('.drawer-scrim').click({ position: { x: 20, y: 300 } })]) {
    if (!await drawer.count()) await openCart(page);
    await close();
    await expect(drawer).toHaveCount(0);
    await expect(page.locator('.search-row input')).toHaveValue('mate');
  }
});

test('a line names what differs from the default', async ({ page }) => {
  await addPizza(page, 'inferno-payload', { size: 'Large', extras: ['cherry_tomatoes'], remove: [/crushed red pepper/i] });
  await openCart(page);
  await expect(page.locator('.cline .mods')).toContainText('+ Cherry tomatoes');
  await expect(page.locator('.cline .mods')).toContainText('− Crushed red pepper');
  await expect(page.locator('.cline .mods')).toContainText('− Fresh jalapeños');
});

test('on a phone the cart fills the page', async ({ page }) => {
  await page.setViewportSize(PHONE);
  await open(page, 'home');
  await page.locator('.bottom-nav').getByRole('link', { name: /^Cart/ }).click();
  await expect.poll(async () => (await page.locator('.drawer').boundingBox())?.width).toBe(390);
});
