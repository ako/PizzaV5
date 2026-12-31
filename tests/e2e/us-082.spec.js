// US-082 Enter a delivery address (.env variables)
const { test, expect, open, add, fill, execute, db, ADDRESS, CONTACT } = require('./lib');

test('the address is checked field by field', async ({ page }) => {
  await add(page, 'pizzas', 'Inferno Payload');
  await open(page, 'checkout');
  const field = id => page.locator('#f-' + id), box = id => page.locator('.field, .mx-textbox, div').filter({ has: field(id) }).last();
  await expect(field('city')).toHaveValue('San Francisco');
  await expect(field('state')).toHaveValue('CA');
  for (const [id, max] of [['line1', 80], ['line2', 80], ['notes', 140]]) {
    await field(id).fill('x'.repeat(max)); await field(id).press('End'); await page.keyboard.type('yz');
    expect((await field(id).inputValue()).length).toBe(max);
  }
  for (const label of ['ADDRESS_LINE_1', 'ADDRESS_LINE_2', 'CITY', 'STATE', 'ZIP_CODE', 'DELIVERY_NOTES']) await expect(page.locator('main').getByLabel(new RegExp(label))).toBeVisible();
  const before = db('select count(*) from "ordering$pizzaorder" where source = \'GUEST\'');
  await fill(page, { ...ADDRESS, ...CONTACT, line1: '   ', zip: '9410', state: 'C1' });
  await execute(page).click();
  const main = page.locator('main');
  await expect(main).toContainText('ADDRESS_LINE_1 is required');
  await expect(main).toContainText('ZIP_CODE must be 5 digits');
  await expect(main).toContainText('STATE must be a 2-letter state code, e.g. CA');
  await expect(page).toHaveURL(/checkout/);
  expect(db('select count(*) from "ordering$pizzaorder" where source = \'GUEST\'')).toBe(before);
  await fill(page, { state: 'ca' });
  await expect(field('state')).toHaveValue('CA');
});
