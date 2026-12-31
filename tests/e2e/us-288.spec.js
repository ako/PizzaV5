// US-288 Busy states and double-submit protection
const { test, expect, open, add, fill, execute, someone, track, orderRow, status, db, ADDRESS } = require('./lib');

test('a double click places one order', async ({ page }) => {
  const contact = someone();
  await add(page, 'pizzas', 'Inferno Payload');
  await open(page, 'checkout');
  await fill(page, { ...ADDRESS, ...contact });
  await execute(page).dblclick();
  await page.waitForURL(/confirmation/, { timeout: 20_000 });
  expect(db(`select count(*) from "ordering$pizzaorder" where contactemail = '${contact.email}'`)).toBe('1');
});

test('a double click cancels once, and the button is busy meanwhile', async ({ page }) => {
  const number = await track(page);
  await page.locator('main').getByRole('button', { name: 'Cancel order' }).click();
  const confirm = page.getByRole('alertdialog').getByRole('button', { name: 'Cancel order' });
  await page.route('**/xas/**', async r => { await new Promise(d => setTimeout(d, 1_800)); await r.continue().catch(() => {}); });
  await confirm.dblclick();
  await expect(confirm).toHaveAttribute('aria-busy', 'true');
  await expect(page.locator('html')).toHaveClass(/is-waiting/, { timeout: 1_700 });
  await expect(page.locator('main')).toContainText('This order was rolled back.', { timeout: 15_000 });
  await page.unroute('**/xas/**');
  expect(db(`select count(*) from "ordering$logline" l join "ordering$pizzaorder" o on o.id = l."ordering$logline_pizzaorder" where o.ordernumber = ${number.slice(3)} and l.tag = 'ROLLBACK'`)).toBe('1');
  expect(orderRow(number, 'status, paymentstatus')).toBe('CANCELLED|REFUNDED');
});
