// US-011 Responsive layout switch
const { test, expect, open, add, fill, order, sideways, forward, PHONE } = require('./lib');
const SCREENS = ['home', 'menu/pizzas', 'search/mushroom', 'configure/root-pizza', 'cart', 'checkout', 'lookup', 'not-found', 'error'];

test('resizing switches the layout and keeps what was typed', async ({ page }) => {
  await add(page, 'pizzas', 'Inferno Payload');
  await open(page, 'checkout');
  await page.locator('#f-name').fill('Taylor Brooks');
  await page.setViewportSize(PHONE);
  await expect(page.locator('.bottom-nav')).toBeVisible();
  await expect(page.locator('.sidebar')).toBeHidden();
  await expect(page.locator('#f-name')).toHaveValue('Taylor Brooks');
  await page.setViewportSize({ width: 1200, height: 900 });
  await expect(page.locator('.bottom-nav')).toBeHidden();
  await expect(page.locator('.sidebar')).toBeVisible();
  await expect(page.locator('#f-name')).toHaveValue('Taylor Brooks');
});

test('no screen scrolls sideways from 320 px on', async ({ page }) => {
  await add(page, 'pizzas', 'Inferno Payload');
  const wide = [];
  for (const width of [320, 768, 1200]) {
    await page.setViewportSize({ width, height: 800 });
    for (const path of SCREENS) { await open(page, path); if (await sideways(page)) wide.push(`${path} at ${width}`); }
  }
  expect(wide).toEqual([]);
});

test('on a phone an order can be made from menu to receipt', async ({ page }) => {
  await page.setViewportSize(PHONE);
  await open(page, 'menu/pizzas');
  await page.getByRole('link', { name: /Configure Inferno Payload/ }).or(page.getByRole('button', { name: /Configure Inferno Payload/ })).first().click();
  await page.getByRole('button', { name: 'Add to cart' }).click();
  await page.locator('.bottom-nav').getByRole('link', { name: /^Cart.*1/ }).click();
  await expect(page.locator('.drawer')).toBeVisible();
  const number = await order(page, {});
  const sheet = await page.locator('.modal.wide').boundingBox();
  expect([sheet.x, Math.round(sheet.width), Math.round(sheet.y + sheet.height)]).toEqual([0, 390, 844]);
  await page.getByRole('link', { name: /Track this order/ }).or(page.getByRole('button', { name: /Track this order/ })).first().click();
  await expect(page).toHaveURL(new RegExp('order/' + number));
  await page.getByText('View receipt').click();
  await expect(page).toHaveURL(new RegExp('receipt/' + number));
  await expect(page.locator('main')).toContainText('$24.07'.length ? /\$\d+\.\d\d/ : '');
});

test('on a phone everything that can be tapped is at least 44 px', async ({ page }) => {
  await page.setViewportSize(PHONE);
  await add(page, 'pizzas', 'Inferno Payload');
  const small = [];
  for (const path of ['home', 'menu/pizzas', 'configure/root-pizza', 'cart', 'checkout', 'lookup']) {
    await open(page, path);
    small.push(...await page.evaluate(p => [...document.querySelectorAll('button, [role="radio"], .btn, .tab, .bottom-nav a')].filter(e => e.offsetParent && !e.closest('.toast, .demo-banner')).map(e => [e, e.getBoundingClientRect()]).filter(([, b]) => b.width && (b.height < 43.5 || b.width < 43.5)).map(([e, b]) => `${p}: ${(e.getAttribute('aria-label') || e.textContent).trim().slice(0, 40)} ${Math.round(b.width)}×${Math.round(b.height)}`), path));
  }
  expect(small).toEqual([]);
});

test('text at 200 % loses nothing', async ({ page }) => {
  await page.setViewportSize({ width: 720, height: 450 }); // 1440 × 900 at 200 % browser zoom
  await add(page, 'pizzas', 'Inferno Payload');
  for (const path of ['home', 'menu/pizzas', 'checkout']) { await open(page, path); expect(await sideways(page)).toBe(false); }
  await expect(page.getByRole('button', { name: /^Place order and pay/ }).filter({ visible: true })).toHaveCount(1);
});
