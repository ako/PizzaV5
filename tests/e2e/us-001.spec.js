// US-001 Customer header and main navigation
const { test, expect, open, add, cartButton, TABLET } = require('./lib');

test('the header shows logo, navigation, search and cart, and no account button', async ({ page }) => {
  for (const size of [null, TABLET]) {
    if (size) await page.setViewportSize(size);
    await open(page, 'home');
    const header = page.locator('.app-header');
    await expect(header.getByRole('link', { name: 'Git Pizza MxDev home' })).toBeVisible();
    await expect(header.locator('.main-nav a')).toHaveText(['./main.js', './menu.ts', './checkout.yml', './track.log']);
    const x = await Promise.all(['.brand', '.main-nav', '.grep', '.icon-btn'].map(async s => (await header.locator(s).boundingBox()).x));
    expect(x).toEqual([...x].sort((a, b) => a - b));
    await expect(header.getByRole('textbox')).toHaveAttribute('placeholder', "grep --pizza '...'");
    await expect(header.getByRole('button', { name: /account|sign in|profile/i })).toHaveCount(0);
  }
  await page.getByRole('link', { name: './menu.ts' }).click();
  await page.waitForURL(/menu/);
  await page.getByRole('link', { name: 'Git Pizza MxDev home' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Architect');
});

test('only the current page is marked as active', async ({ page }) => {
  await open(page, 'menu/pizzas');
  const active = page.locator('.main-nav a.active');
  await expect(active).toHaveText(['./menu.ts']);
  await expect(page.locator('.main-nav [aria-current="page"]')).toHaveText(['./menu.ts']);
  const style = await active.evaluate(e => { const s = getComputedStyle(e), a = getComputedStyle(e, '::after'); return { color: s.color, line: [s.borderBottomWidth, a.height, s.boxShadow].join() }; });
  expect(style.color).not.toBe(await page.locator('.main-nav a').first().evaluate(e => getComputedStyle(e).color));
  expect(style.line).toContain('2px');
});

test('the cart button counts the items without a reload', async ({ page }) => {
  await add(page, 'pizzas', 'Inferno Payload');
  await add(page, 'drinks', 'Mate Compiler Tonic', 'Mate Compiler Tonic');
  await expect(cartButton(page).locator('.count-bubble')).toHaveText('3');
  await page.evaluate(() => { window.notReloaded = true; });
  await page.getByRole('button', { name: /^Add Mate Compiler Tonic/ }).first().click();
  await expect(cartButton(page).locator('.count-bubble')).toHaveText('4');
  expect(await page.evaluate(() => window.notReloaded)).toBe(true);
  await page.getByRole('link', { name: './checkout.yml' }).click();
  await expect(page).toHaveURL(/checkout/);
});

test('the checkout link is disabled while the cart is empty', async ({ page }) => {
  await open(page, 'home');
  const link = page.locator('.main-nav a', { hasText: './checkout.yml' });
  await expect(link).toHaveAttribute('aria-disabled', 'true');
  await expect(link).toHaveAttribute('title', /manifest is empty/);
  await link.click({ force: true });
  await page.waitForTimeout(500);
  await expect(page).not.toHaveURL(/checkout/);
});

test('Enter in the header search opens the results, the cart button opens the drawer', async ({ page }) => {
  await open(page, 'home');
  const search = page.locator('.app-header').getByRole('textbox');
  await search.fill('truffle');
  await search.press('Enter');
  await expect(page).toHaveURL(/search\/truffle/);
  await expect(page.locator('.search-row [role="status"]')).toContainText("'truffle'");
  await cartButton(page).click();
  await expect(page.locator('.drawer')).toBeVisible();
  expect((await page.locator('.drawer').boundingBox()).width).toBe(480);
});
