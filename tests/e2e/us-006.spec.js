// US-006 Official brand and logo only
const { test, expect, open, PHONE } = require('./lib');
const SCREENS = { home: 'Git Pizza MxDev — Architect Your Perfect Crust', 'menu/pizzas': 'Menu — Git Pizza MxDev', 'configure/root-pizza': /^.+ — Git Pizza MxDev$/, cart: /^.+ — Git Pizza MxDev$/, lookup: /^.+ — Git Pizza MxDev$/, 'not-found': /^.+ — Git Pizza MxDev$/, error: /^.+ — Git Pizza MxDev$/ };

test('titles, favicon and logos follow the brand', async ({ page }) => {
  for (const [path, title] of Object.entries(SCREENS)) {
    await open(page, path);
    await expect(page).toHaveTitle(title);
    const text = await page.locator('body').innerText();
    expect(text).not.toMatch(/PIZZA_OS|Pizza MxDev Logo|Lorem|Mendix/);
    const logos = await page.locator('img[src*="logo"], img[src*="brand"]').evaluateAll(all => all.map(i => i.getAttribute('src')));
    for (const src of logos) expect(src).toMatch(/^\/img\/brand\/logo-(horizontal|mark|mono-black)\.(svg|png)$/);
  }
  await expect(page.locator('link[rel~="icon"]').first()).toHaveAttribute('href', /favicon\.svg/);
  expect((await page.request.get('/img/brand/favicon.svg')).status()).toBe(200);
});

test('the header has the horizontal logo, on a phone the mark', async ({ page }) => {
  await open(page, 'home');
  const brand = page.locator('.app-header .brand');
  await expect(brand).toHaveAccessibleName(/Git Pizza MxDev/);
  await expect(brand.locator('.logo-h')).toBeVisible();
  await expect(brand.locator('.logo-m')).toBeHidden();
  await expect(brand).toHaveText('');
  await expect(page.locator('main')).toContainText('Architect Your Perfect Crust');
  await page.setViewportSize(PHONE);
  await expect(brand.locator('.logo-h')).toBeHidden();
  await expect(brand.locator('.logo-m')).toBeVisible();
});
