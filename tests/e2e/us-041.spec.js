// US-041 Open the configurator with the default configuration
const { test, expect, open, configure } = require('./lib');

test('Configure opens the default build of the pizza', async ({ page }) => {
  await open(page, 'menu/pizzas');
  await page.getByRole('link', { name: 'Configure Inferno Payload' }).click();
  await expect(page).toHaveURL(/configure\/inferno-payload/);
  const main = page.locator('main');
  for (const text of ['configure_module.ts', './pizzas/inferno-payload.ts', 'v2.4', 'Inferno Payload', 'Diavola']) await expect(main).toContainText(text);
  await expect(page.locator('.live-img img')).toHaveAttribute('src', /pz-\d\d-inferno-payload\.jpg/);
  await expect(page.locator('[role="radio"][aria-checked="true"]')).toHaveText([/Medium/i, /neapolitan_core/, /san_marzano/, /buffalo_mozzarella/]);
  await expect(page.locator('.xopt.on')).toHaveCount(0);
  await expect(page.locator('.ing .nm')).toHaveText([/spianata/i, /Calabrian chili oil/i, /crushed red pepper/i, /fresh jalapeños/i], { useInnerText: true }).catch(async () => expect((await page.locator('.ing .nm').allInnerTexts()).map(t => t.toLowerCase()).sort()).toEqual(['calabrian chili oil', 'crushed red pepper', 'fresh jalapeños', 'spianata calabrese']));
  await expect(page.locator('.ing').filter({ hasText: /spianata/i })).toContainText('fixed');
  await expect(page.locator('.ing').filter({ hasText: /jalapeños/i })).toContainText('SOLD_OUT');
});

test('the unit price of every default build equals the price on the card', async ({ page }) => {
  test.setTimeout(60_000);
  await open(page, 'menu/pizzas');
  const cards = await page.locator('.pcard').evaluateAll(all => all.map(c => [c.querySelector('a[href*="/configure/"]').getAttribute('href').split('/').pop(), c.querySelector('.price').textContent.split(' ')[0]]));
  expect(cards).toHaveLength(12);
  for (const [key, price] of cards) { const c = await configure(page, key); await expect(c.price).toHaveText(price); }
});

test('an unknown pizza shows the not-found page', async ({ page }) => {
  await open(page, 'configure/no-such-pizza');
  await expect(page.locator('main')).toContainText('404');
});
