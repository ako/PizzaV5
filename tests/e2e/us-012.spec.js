// US-012 Dev labels with plain meaning
const { test, expect, open, add, openCart, order, settled } = require('./lib');

test('dev labels carry their plain meaning', async ({ page }) => {
  await open(page, 'configure/root-pizza');
  for (const [label, plain] of [['scale_factor', 'size'], ['core_kernel', 'crust'], ['base_layer', 'sauce'], ['cheese_driver', 'cheese'], ['dependencies', 'Extra toppings'], ['default_recipe', 'Default ingredients']])
    await expect(page.locator('.section-label', { hasText: new RegExp(label, 'i') }).first()).toContainText(plain);
  await add(page, 'pizzas', 'Inferno Payload');
  await openCart(page);
  await expect(page.locator('.drawer')).toHaveAccessibleName(/MANIFEST\.LOCK.*cart/);
  await expect(page.getByRole('button', { name: 'Empty cart' })).toContainText('rm -rf');
});

test('buttons that spend money or cancel say so, badges have a plain name', async ({ page }) => {
  await add(page, 'pizzas', 'Inferno Payload');
  await open(page, 'checkout');
  await expect(page.getByRole('button', { name: /^Place order and pay \$/ }).filter({ visible: true })).toContainText('Execute Order --force');
  const number = await order(page, { pickup: true });
  await open(page, 'order/' + number);
  await settled(page);
  await expect(page.getByRole('button', { name: 'Cancel order' })).toContainText('Rollback order');
  const badge = page.locator('.trk-head .badge').first();
  await expect(badge).toContainText(/QUEUED/);
  expect(await badge.innerText() + await badge.getAttribute('title') + await badge.locator('.sr-only').allTextContents()).toMatch(/[Ii]n the queue|Waiting|received|queue/i);
});
