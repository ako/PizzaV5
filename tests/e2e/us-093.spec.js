// US-093 Pickup details
const { test, expect, open, add, db } = require('./lib');

test('pickup shows the store and when the order is ready', async ({ page }) => {
  await add(page, 'pizzas', 'Inferno Payload');
  await open(page, 'checkout');
  await page.getByRole('radio', { name: /PICKUP/ }).click();
  const main = page.locator('main');
  for (const text of ['Git Pizza MxDev — Mission Kitchen', '2140 Folsom Street, San Francisco, CA 94110', '(415) 555-0142']) await expect(main).toContainText(text);
  const shown = (await main.innerText()).match(/Ready at about\s+~?(\d\d):(\d\d)/);
  expect(shown).not.toBeNull();
  const [h, m] = db(`select to_char((now() + interval '140 seconds') at time zone 'America/Los_Angeles', 'HH24:MI')`).split(':').map(Number);
  expect(Math.abs((h * 60 + m) - (+shown[1] * 60 + +shown[2]))).toBeLessThanOrEqual(1);
  await expect(page.locator('#f-name')).toHaveAttribute('aria-required', 'true');
});
