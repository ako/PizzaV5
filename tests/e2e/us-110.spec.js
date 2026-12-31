// US-110 Order confirmation (DEPLOYMENT SUCCESSFUL // 200 OK)
const { test, expect, add, order, orderRow, someone, toast, db, ADDRESS } = require('./lib');
test.use({ permissions: ['clipboard-read', 'clipboard-write'] });

test('the confirmation shows hash, time, payment and tracking link', async ({ page }) => {
  await add(page, 'pizzas', 'Inferno Payload');
  const contact = someone(), number = await order(page, { contact, address: { ...ADDRESS, zip: '94105' } });
  const box = page.getByRole('dialog'), [hash, transaction, token] = orderRow(number, 'commithash, transactionid, trackingtoken').split('|');
  for (const text of ['DEPLOYMENT SUCCESSFUL // 200 OK', '#' + hash.replace('#', ''), number, 'Oven assigned when baking starts', transaction, 'Visa •••• 4242', contact.email, 'No emails are sent in this demo.', '[INIT]'.slice(1, 5)]) await expect(box).toContainText(text);
  await expect(box).toContainText(/\d\/2 ovens online · thermal load \d+%/i);
  await expect(box).not.toContainText(/OVEN_0\d/);
  await expect(box).toContainText(/about ~?\d\d:\d\d/);
  const [m, s] = (await box.locator('[data-countdown]').innerText()).split(':').map(Number);
  const free = db(`select count(*) from "ordering$pizzaorder" where status in ('QUEUED', 'BAKING') and ordernumber <> ${number.slice(3)}`);
  if (+free < 4 && db(`select count(*) from "simulation$courier" where status = 'AVAILABLE'`) !== '0') { expect(m * 60 + s).toBeGreaterThan(330); expect(m * 60 + s).toBeLessThanOrEqual(349); }
  await box.getByRole('button', { name: 'Copy commit hash' }).click();
  await expect(toast(page, /copied/i)).toBeVisible();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toContain(hash.replace('#', ''));
  await expect(box.getByRole('textbox', { name: 'Tracking link' })).toHaveValue(new RegExp(`^http.*/p/track/${token}$`));
  await box.getByRole('button', { name: 'Copy tracking link' }).click();
  await expect.poll(() => page.evaluate(() => navigator.clipboard.readText())).toContain('/p/track/' + token);
  await box.getByRole('button', { name: 'Close and track this order' }).click();
  await expect(page).toHaveURL(new RegExp('order/' + number));
  await page.reload();
  await expect(page.locator('main')).toContainText('DEPLOYMENT_STATUS');
  await expect(page.getByRole('dialog')).toHaveCount(0);
});
