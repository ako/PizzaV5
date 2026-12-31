// US-085 Contact details
const { test, expect, open, add, fill, execute, settled, ADDRESS } = require('./lib');

test('name, email and phone are required and checked', async ({ page }) => {
  await add(page, 'pizzas', 'Inferno Payload');
  await open(page, 'checkout');
  const main = page.locator('main');
  for (const id of ['name', 'email', 'phone']) { await expect(page.locator('#f-' + id)).toHaveValue(''); await expect(page.locator('#f-' + id)).toHaveAttribute('aria-required', 'true'); }
  await expect(main).toContainText('You can find this order later with the order number and this email.');
  await fill(page, { ...ADDRESS, phone: '415 555 0199' });
  await expect(page.locator('#f-phone')).toHaveValue('(415) 555-0199');
  await fill(page, { phone: '' }); await fill(page, { phone: '+1 (415) 555-0199' });
  await expect(page.locator('#f-phone')).toHaveValue('(415) 555-0199');
  await fill(page, { email: 'taylor@', phone: '555-01' });
  await execute(page).click();
  await expect(main).toContainText('CONTACT_NAME is required');
  await expect(main).toContainText('CONTACT_EMAIL is not a valid email address');
  await expect(main).toContainText('CONTACT_PHONE must be a 10-digit US phone number');
  await page.getByRole('radio', { name: /PICKUP/ }).click();
  await execute(page).click();
  await expect(main).toContainText('CONTACT_NAME is required');
  await expect(page).toHaveURL(/checkout/);
});

test('a filled email address can be replaced while the page answers', async ({ page }) => {
  await add(page, 'pizzas', 'Inferno Payload');
  await open(page, 'checkout');
  const email = page.getByLabel(/^CONTACT_EMAIL/);
  await expect(email).toHaveAttribute('inputmode', 'email');
  for (const address of ['first@example.com', 'second@example.com']) {
    await page.getByLabel(/^CONTACT_NAME/).fill('Kim ' + address[0]);
    await page.keyboard.press('Tab');
    await page.keyboard.type(address, { delay: 30 });
    await expect(email).toHaveValue(address);
    await page.keyboard.press('Tab');
    await settled(page);
  }
});
