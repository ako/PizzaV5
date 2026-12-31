// US-101 Choose a payment method and demo test card
const { test, expect, open, add, execute, fill, db, ADDRESS, CONTACT } = require('./lib');

test('methods and test cards, and no card field anywhere', async ({ page }) => {
  await add(page, 'pizzas', 'Inferno Payload');
  await open(page, 'checkout');
  const main = page.locator('main'), methods = page.getByRole('radiogroup', { name: 'Payment method' }).getByRole('radio'), cards = page.getByRole('radiogroup', { name: 'Demo test card' }).getByRole('radio');
  await expect(methods).toHaveText([/Card/, /Apple Pay/, /Google Pay/]);
  await expect(main).toContainText('SIMULATED');
  await expect(cards).toHaveText([/Visa •••• 4242.*Approves/i, /Mastercard •••• 4444.*Approves/i, /Visa •••• 0002.*Declined/i, /Visa •••• 9995.*Insufficient funds/i, /Amex •••• 0005.*timeout/i]);
  await expect(cards.first()).toHaveAttribute('aria-checked', 'true');
  expect(await page.locator('input').evaluateAll(all => all.map(i => [i.id, i.name, i.autocomplete, i.placeholder].join(' ')).filter(t => /card|cc-|cvc|expir/i.test(t)))).toEqual([]);
  await methods.nth(1).click();
  await expect(cards).toHaveCount(0);
  await expect(methods.nth(1)).toHaveAttribute('aria-checked', 'true');
  await methods.nth(0).click();
  await expect(cards).toHaveCount(5);
});
