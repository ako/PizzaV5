// US-091 Place the order (Execute Order --force)
const { test, expect, open, add, exampleA, fill, execute, cartButton, db, ADDRESS, CONTACT } = require('./lib');

test('one order is created with everything the guest chose', async ({ page }) => {
  await exampleA(page);
  await open(page, 'checkout');
  await fill(page, { ...ADDRESS, ...CONTACT });
  await expect(execute(page)).toHaveAccessibleName('Place order and pay $68.62');
  await expect(execute(page)).toContainText('Execute Order --force');
  const last = +db('select max(ordernumber) from "ordering$pizzaorder"');
  await execute(page).dblclick();
  const sheet = page.getByRole('dialog', { name: /./ }).last();
  await expect(page.locator('.scr-07 .modal')).toContainText('Charging $68.62 to Visa •••• 4242');
  await expect(cartButton(page).locator('.count-bubble')).toHaveText('4');
  const orders = db(`select ordernumber, status, source, length(commithash), length(trackingtoken) > 15, total, contactname, zip from "ordering$pizzaorder" where ordernumber > ${last} and contactemail = '${CONTACT.email}' and total = 6862 order by 1 desc limit 1`).split('\n');
  expect(orders[0]).toMatch(/^\d+\|PAYMENT_PENDING\|GUEST\|7\|t\|6862\|Taylor Brooks\|94110$/);
  const number = orders[0].split('|')[0];
  const id = db(`select id from "ordering$pizzaorder" where ordernumber = ${number}`);
  expect(db(`select count(*), sum(quantity) from "ordering$orderline" where "ordering$orderline_pizzaorder" = ${id}`)).toBe('3|4');
  expect(db(`select attemptnumber, status from "ordering$paymentattempt" where "ordering$paymentattempt_pizzaorder" = ${id}`)).toBe('1|PROCESSING');
  expect(+db(`select count(*) from "ordering$logline" where "ordering$logline_pizzaorder" = ${id}`)).toBeGreaterThanOrEqual(2);
  await page.waitForURL(/confirmation/);
  await expect(cartButton(page).locator('.count-bubble')).toHaveCount(0);
});

test('with missing fields nothing is ordered and the focus goes to the first', async ({ page }) => {
  await add(page, 'pizzas', 'Inferno Payload');
  await open(page, 'checkout');
  await execute(page).click();
  await expect(page.locator('main')).toContainText('Lint failed: 5 env variables need attention.');
  await expect(page.locator('#f-line1')).toBeFocused();
  await expect(page.locator('.scr-07')).toHaveCount(0);
});
