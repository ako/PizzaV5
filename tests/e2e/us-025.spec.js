// US-025 Category tabs and product cards
const { test, expect, open, settled, PHONE, TABLET } = require('./lib');
const columns = page => page.locator('.menu-group .cards').first().evaluate(e => getComputedStyle(e).gridTemplateColumns.split(' ').length);

test('four tabs hold 12, 5, 5 and 3 products', async ({ page }) => {
  await open(page, 'menu/pizzas');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Build Your Instance');
  const tabs = page.getByRole('tab');
  await expect(tabs).toHaveText([/pizzas\.json.*Pizzas/s, /sides\.yml.*Sides & Dips/s, /drinks\.env.*Drinks/s, /desserts\.md.*Desserts/s]);
  await expect(tabs.first()).toHaveAttribute('aria-selected', 'true');
  const names = [];
  for (const [i, count] of [12, 5, 5, 3].entries()) {
    await tabs.nth(i).click();
    await expect(tabs.nth(i)).toHaveAttribute('aria-selected', 'true');
    await expect(page).toHaveURL(new RegExp('menu/' + ['pizzas', 'sides', 'drinks', 'desserts'][i]));
    await settled(page); // sides and drinks both have five cards
    await expect(page.locator('.pcard .fname').first()).toHaveText([/root-pizza/, /garlic-knot/, /./, /tiramisu/][i]);
    await expect(page.locator('.pcard')).toHaveCount(count);
    if (i === 2) await expect(page.locator('.pcard', { hasText: 'Mate Compiler Tonic' })).toHaveCount(1);
    names.push(...await page.locator('.pcard h3').allInnerTexts());
    for (const src of await page.locator('.pcard img').evaluateAll(all => all.map(x => x.getAttribute('src')))) expect(src).toMatch(/\/img\/products\/(pz|sd|dr|ds)-\d\d-[a-z0-9-]+\.jpg$/);
    await expect(page.locator('.pcard .img-ph')).toHaveCount(0);
  }
  expect(new Set(names).size).toBe(25);
});

test('cards show names, path, version, badges and prices', async ({ page }) => {
  await open(page, 'menu/pizzas');
  const card = name => page.locator('.pcard').filter({ has: page.getByRole('heading', { name, exact: true }) });
  const root = card('The Root Pizza');
  await expect(root).toContainText('Margherita');
  await expect(root.locator('.fname')).toHaveAttribute('title', './pizzas/root-pizza.ts');
  await expect(root).toContainText('v1.0-LTS');
  await expect(root).toContainText('<Vegetarian />');
  await expect(root).toContainText('<Classic />');
  await expect(root.locator('.price')).toHaveText('$14.99 · 12"');
  await expect(root.getByRole('link', { name: 'Configure The Root Pizza' })).toBeVisible();
  await expect(root.getByRole('button', { name: /^Add The Root Pizza/ })).toContainText('+ import');
  await expect(card('Inferno Payload')).toContainText('HOTFIX_SPICY: HOT');
  await expect(card('Low-Mem Garden')).toContainText('<Vegan />');
  await expect(card('Boolean Pepperoni')).toContainText('<BestSeller />');
  await expect(card('Boolean Pepperoni')).toContainText('HOTFIX_SPICY: MILD');
  await expect(card('Calzone Container').locator('.price')).toHaveText('$16.49 · 12"');
  await expect(card('Binary BBQ').locator('.price')).toHaveText('$19.99 · 12"');
  await open(page, 'menu/sides'); await expect(card('Garlic Knot Loop').locator('.price')).toHaveText('$6.50');
  await open(page, 'menu/drinks'); await expect(card('Mate Compiler Tonic').locator('.price')).toHaveText('$4.50');
  await expect(card('Mate Compiler Tonic')).toContainText('12 fl oz can');
  await open(page, 'menu/desserts'); await expect(card('Tiramisu Stack').locator('.price')).toHaveText('$7.50');
});

test('the cards take one, two or more columns', async ({ page }) => {
  await open(page, 'menu/pizzas');
  expect(await columns(page)).toBeGreaterThanOrEqual(2);
  await page.setViewportSize(TABLET); await expect.poll(() => columns(page)).toBe(2);
  await page.setViewportSize(PHONE); await expect.poll(() => columns(page)).toBe(1);
});
