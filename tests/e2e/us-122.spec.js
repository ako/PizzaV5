// US-122 Pipeline stepper
const { test, expect, track, forward, atShare, open } = require('./lib');

test('a delivery goes through its five stages', async ({ page }) => {
  test.setTimeout(80_000);
  const number = await track(page), steps = page.locator('.pipe-step'), current = page.locator('.pipe-step[aria-current="step"]');
  await expect(steps).toHaveText([/QUEUED/, /BAKING/, /QA_CHECK/, /DISPATCH/, /DEPLOYED/]);
  await forward(number, 'BAKING'); atShare(number, 0.5, 90);
  await open(page, 'order/' + number);
  await expect(current).toContainText('BAKING');
  expect(+await page.getByRole('progressbar', { name: 'Bake progress' }).getAttribute('aria-valuenow')).toBeGreaterThanOrEqual(50);
  expect(+await page.getByRole('progressbar', { name: 'Bake progress' }).getAttribute('aria-valuenow')).toBeLessThanOrEqual(57);
  await expect(steps.first()).toHaveClass(/done/);
  await expect(steps.first()).toContainText(/\d\d:\d\d/);
  await expect(steps.nth(3)).not.toHaveClass(/done|current/);
  await forward(number, 'OUT_FOR_DELIVERY');
  await expect(current).toContainText('Courier on the way', { timeout: 6_000 });
  await expect(current).toContainText('DISPATCH');
});

test('a pickup has its own stages', async ({ page }) => {
  await track(page, { pickup: true });
  await expect(page.locator('.pipe-step')).toHaveText([/QUEUED/, /BAKING/, /QA_CHECK/, /READY_TO_PULL/, /PULLED/]);
});
