// US-026 Ingredients shown as a code block
const { test, expect, open } = require('./lib');

test('the code block shows the default configuration from the data', async ({ page }) => {
  await open(page, 'menu/pizzas');
  const code = name => page.locator('.pcard').filter({ has: page.getByRole('heading', { name, exact: true }) }).locator('pre.code');
  const root = code('The Root Pizza');
  await expect(root).toHaveAttribute('aria-label', 'Ingredients');
  for (const part of ['const pizza = {', "crust: 'Neapolitan Core'", "sauce: 'San Marzano Tomato'", "cheese: 'Fior di Latte Mozzarella'"]) await expect(root).toContainText(part);
  const text = await root.innerText();
  expect(text.toLowerCase().indexOf('fresh basil')).toBeGreaterThan(0);
  expect(text.toLowerCase().indexOf('extra-virgin olive oil')).toBeGreaterThan(text.toLowerCase().indexOf('fresh basil'));
  const colors = await root.evaluate(e => ['.k', '.s', '.p'].map(c => getComputedStyle(e.querySelector(c)).color));
  expect(new Set(colors).size).toBe(3);
  const quad = code('Quad-Core Formaggi');
  await expect(quad).toContainText('sauce: null');
  for (const cheese of ['gorgonzola dolce', 'fontina', 'parmesan-style hard cheese', 'extra-virgin olive oil']) await expect(quad).toContainText(new RegExp(cheese, 'i'));
});
