// US-121 Open the tracking page
const { test, expect, open, track, orderRow, signOut } = require('./lib');

test('the owner and the tracking link open the order, nobody else', async ({ page, browser }) => {
  const number = await track(page), main = page.locator('main'), [hash, token] = orderRow(number, 'commithash, trackingtoken').split('|');
  for (const text of ['DEPLOYMENT_STATUS', number, hash]) await expect(main).toContainText(text);
  await expect(main).toContainText(/DELIVERY/i);
  await expect(main).toContainText(/PLACED: \d{4}-\d\d-\d\d \d\d:\d\d/);
  await expect(main.locator('.badge').first()).toContainText(/QUEUED|BAKING/);
  await open(page, 'home');
  await page.locator('.home-order').click();
  await expect(page).toHaveURL(new RegExp('order/' + number));
  const other = await (await browser.newContext()).newPage();
  await open(other, 'order/' + number);
  await expect(other.getByText('CRUST_NOT_FOUND', { exact: true })).toBeVisible();
  await expect(other.locator('body')).not.toContainText(hash);
  await open(other, 'track/' + token);
  await expect(other.locator('main')).toContainText('DEPLOYMENT_STATUS');
  await expect(other.locator('main')).toContainText(number);
  await signOut(other);
});
