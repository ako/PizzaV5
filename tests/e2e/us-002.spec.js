// US-002 Project Explorer sidebar (desktop)
const { test, expect, open, add, order, forward, PHONE, TABLET } = require('./lib');

test('the explorer lists the categories and opens them', async ({ page }) => {
  await open(page, 'menu/pizzas');
  const bar = page.locator('.sidebar');
  await expect(bar).toContainText('src/pizza-mxdev/');
  expect((await bar.boundingBox()).width).toBe(256);
  await expect(bar.getByRole('button', { name: 'Categories' })).toBeVisible();
  const files = bar.locator('.sub a');
  if (!await files.count()) await bar.getByRole('button', { name: 'Categories' }).click();
  await expect(files).toHaveText(['pizzas.json', 'sides.yml', 'drinks.env', 'desserts.md']);
  await files.filter({ hasText: 'drinks.env' }).click();
  await expect(page).toHaveURL(/menu\/drinks/);
  await expect(page.getByRole('tab', { selected: true })).toContainText('drinks.env');
  await page.locator('.sidebar').getByRole('link', { name: 'New Branch' }).click();
  await expect(page).toHaveURL(/menu\/pizzas/);
  await page.locator('.sidebar').getByRole('link', { name: 'Root' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Architect');
});

test('without an order there are no deployments, and never logs, settings or an account', async ({ page }) => {
  await open(page, 'menu/pizzas');
  await expect(page.locator('.sidebar')).not.toContainText(/deployments|logs|settings|account|profile/i);
});

test('Active_Deployments lists the latest order of this session', async ({ page }) => {
  await add(page, 'pizzas', 'Inferno Payload');
  const number = await order(page, { pickup: true });
  await forward(number, 'BAKING');
  await open(page, 'menu/pizzas');
  const bar = page.locator('.sidebar'), button = bar.getByRole('button', { name: /Active_Deployments/i });
  if (await button.getAttribute('aria-expanded') === 'false') await button.click();
  await expect(bar.locator('.sub-order')).toHaveCount(1);
  await expect(bar.locator('.sub-order')).toContainText(number);
  await expect(bar.locator('.sub-order .badge')).toContainText('BAKING');
  await bar.locator('.sub-order').click();
  await expect(page).toHaveURL(new RegExp('order/' + number));
});

test('the sidebar makes room on a tablet and is absent on a phone', async ({ page }) => {
  await page.setViewportSize(TABLET);
  await open(page, 'menu/pizzas');
  const box = await page.locator('.sidebar').boundingBox();
  expect(box === null || box.width < 100).toBe(true);
  await page.setViewportSize(PHONE);
  await expect(page.locator('.sidebar')).toBeHidden();
});
