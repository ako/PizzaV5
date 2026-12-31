// US-072 Cart persistence in the guest session
const { test, expect, open, exampleB, signOut } = require('./lib');

test('the cart survives a reload and belongs to one browser', async ({ page, browser }) => {
  await exampleB(page);
  await page.reload();
  await expect(page.locator('.app-header .count-bubble')).toHaveText('2');
  await open(page, 'lookup');
  await expect(page.locator('.app-header .count-bubble')).toHaveText('2');
  const other = await browser.newPage();
  await open(other, 'home');
  await expect(other.locator('.app-header .count-bubble')).toHaveCount(0);
  await signOut(other);
  await other.close();
});
