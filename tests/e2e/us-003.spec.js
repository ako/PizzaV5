// US-003 Phone bottom tab bar
const { test, expect, open, add, PHONE } = require('./lib');
test.use({ viewport: PHONE });

test('three tabs lead to menu, cart and tracking', async ({ page }) => {
  await open(page, 'home');
  const bar = page.locator('.bottom-nav');
  expect(Math.round((await bar.boundingBox()).height)).toBeGreaterThanOrEqual(64);
  await expect(bar.getByRole('link')).toHaveCount(3);
  await expect(bar).toHaveText(/Source.*Deploy.*Trace/s);
  await expect(bar.locator('.ms')).toHaveCount(3);
  for (const tab of await bar.getByRole('link').all()) { const b = await tab.boundingBox(); expect(Math.min(b.width, b.height)).toBeGreaterThanOrEqual(44); }
  await expect(bar.locator('.count-bubble')).toHaveCount(0);
  await bar.getByRole('link', { name: 'Menu (Source)' }).click();
  await expect(page).toHaveURL(/menu\/pizzas/);
  const active = page.locator('.bottom-nav a.active');
  await expect(active).toContainText('Source');
  expect(await active.evaluate(e => getComputedStyle(e).color)).not.toBe(await page.locator('.bottom-nav a:not(.active)').first().evaluate(e => getComputedStyle(e).color));
  await page.locator('.bottom-nav').getByRole('link', { name: /Track order/ }).click();
  await expect(page).toHaveURL(/lookup/);
  await page.locator('.bottom-nav').getByRole('link', { name: /^Cart/ }).click();
  await expect(page).toHaveURL(/cart/);
  expect((await page.locator('.drawer').boundingBox()).width).toBe(390);
});

test('the Deploy tab counts the items and an open sheet covers the bar', async ({ page }) => {
  await add(page, 'drinks', 'Mate Compiler Tonic', 'Mate Compiler Tonic', 'Mate Compiler Tonic');
  await expect(page.locator('.bottom-nav .count-bubble')).toHaveText('3');
  await page.getByRole('button', { name: /^Details, allergens and nutrition of Mate/ }).click();
  await page.locator('.modal').waitFor();
  const covered = await page.evaluate(() => { const b = document.querySelector('.bottom-nav').getBoundingClientRect(); return !document.elementFromPoint(b.x + 60, b.y + b.height / 2).closest('.bottom-nav'); });
  expect(covered).toBe(true);
});

test('the phone header is 56 px high with logo and cart only', async ({ page }) => {
  await open(page, 'menu/pizzas');
  const header = page.locator('.app-header');
  expect(Math.round((await header.boundingBox()).height)).toBe(56);
  await expect(header.locator('.main-nav')).toBeHidden();
  await expect(header.getByRole('button', { name: /^Cart/ })).toBeVisible();
  await header.getByRole('link', { name: 'Git Pizza MxDev home' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Architect');
});
