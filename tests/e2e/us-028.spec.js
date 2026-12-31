// US-028 Quick add (+ import)
const { test, expect, open, add, openCart, quickAdd, toast, settled, db } = require('./lib');

test('+ import adds the default configuration and merges equal lines', async ({ page }) => {
  await add(page, 'pizzas', 'The Root Pizza');
  await expect(toast(page, 'The Root Pizza')).toBeVisible();
  await quickAdd(page, 'The Root Pizza').click();
  await expect(page.locator('.app-header .count-bubble')).toHaveText('2');
  await add(page, 'drinks', 'Cola Cache');
  await openCart(page);
  const lines = page.locator('.cline');
  await expect(lines).toHaveCount(2);
  await expect(lines.first()).toContainText('Medium 12"');
  await expect(lines.first()).toContainText('Neapolitan Core');
  await expect(lines.first().locator('.amt')).toContainText('$14.99/unit');
  await expect(lines.first().locator('.val')).toHaveText('2');
  await expect(lines.last()).toContainText('Cola Cache');
  await expect(lines.last()).toContainText('12 fl oz can');
  expect(db(`select l.size, l.unitprice from "ordering$cartline" l join "catalog$product" p on p.id = l."ordering$cartline_product" where p.name = 'Cola Cache' order by l.id desc limit 1`)).toBe('REGULAR|275');
  await expect(lines.last().locator('.price')).toHaveText('$2.75');
});

test('an ingredient that is out of stock is left out, and the toast says so', async ({ page }) => {
  await add(page, 'pizzas', 'Inferno Payload');
  await expect(toast(page, /Fresh jalapeños/i)).toContainText(/unavailable today.*left out|left out/i);
  await openCart(page);
  await expect(page.locator('.cline')).toContainText('$18.49');
  await expect(page.locator('.cline')).toContainText(/− ?Fresh jalapeños/);
});

test('a sold-out product cannot be added, and ten is the maximum per line', async ({ page }) => {
  await open(page, 'menu/desserts');
  await expect(page.getByRole('button', { name: 'Tiramisu Stack is sold out today' })).toBeDisabled();
  await open(page, 'menu/drinks');
  await page.getByRole('button', { name: /^Details, allergens and nutrition of Cola/ }).click();
  for (let i = 0; i < 9; i++) await page.locator('.modal').getByRole('button', { name: 'Increase quantity' }).click();
  await page.locator('.modal').getByRole('button', { name: 'Add to cart' }).click();
  await expect(page.locator('.app-header .count-bubble')).toHaveText('10');
  await quickAdd(page, 'Cola Cache').click();
  await expect(toast(page, 'maximum per line is 10')).toBeVisible();
  await expect(page.locator('.app-header .count-bubble')).toHaveText('10');
});
