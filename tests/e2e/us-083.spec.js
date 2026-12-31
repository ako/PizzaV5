// US-083 Delivery-zone check
const { test, expect, open, add, fill, execute, ADDRESS, CONTACT } = require('./lib');

test('the ZIP code tells whether we deliver', async ({ page }) => {
  await add(page, 'pizzas', 'Inferno Payload');
  await open(page, 'checkout');
  const main = page.locator('main'), zip = page.locator('#f-zip');
  await zip.fill('94105');
  await expect(main.locator('.field-ok')).toContainText(/ZONE_OK.*Rincon Hill \/ Financial District · 2\.8 mi/);
  await zip.fill('94110');
  await expect(main.locator('.field-ok')).toContainText('Mission · 0.8 mi');
  await fill(page, { ...ADDRESS, ...CONTACT, zip: '94121' });
  const out = page.locator('.notice.error').filter({ hasText: '94121' });
  await expect(out).toContainText(/outside/);
  expect((await out.innerText()).match(/\b94\d{3}\b/g).filter(z => z !== '94121')).toHaveLength(8);
  await expect(execute(page)).toBeDisabled();
  await out.getByRole('button', { name: 'Switch to pickup' }).click();
  await expect(page.getByRole('radio', { name: /PICKUP/ })).toHaveAttribute('aria-checked', 'true');
  await expect(out).toHaveCount(0);
  await expect(execute(page)).toBeEnabled();
});
