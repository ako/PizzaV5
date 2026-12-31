// US-022 Featured modules carousel
const { test, expect, open, toast, PHONE } = require('./lib');

test('the six featured pizzas can be added, configured and browsed', async ({ page }) => {
  await open(page, 'home');
  const cards = page.locator('.carousel .pcard');
  await expect(cards.locator('h3')).toHaveText(['The Root Pizza', 'Boolean Pepperoni', 'SQL Supreme', 'Binary BBQ', 'Inferno Payload', 'Low-Mem Garden']);
  const root = cards.first();
  await expect(root).toContainText('Margherita');
  await expect(root).toContainText('v1.0-LTS');
  await expect(root.locator('.price')).toHaveText('$14.99 · 12"');
  await expect(root.locator('img')).toHaveAttribute('src', /pz-01-root-pizza\.jpg/);
  await expect(root.locator('.feat-desc')).not.toBeEmpty();
  const box = page.locator('.carousel');
  await page.waitForTimeout(1500);
  expect(await box.evaluate(e => e.scrollLeft)).toBe(0);
  await page.getByRole('button', { name: 'Next modules' }).focus();
  await page.keyboard.press('Enter');
  await expect.poll(() => box.evaluate(e => e.scrollLeft)).toBeGreaterThan(100);
  await page.getByRole('button', { name: 'Previous modules' }).click();
  await expect.poll(() => box.evaluate(e => e.scrollLeft)).toBeLessThan(5);
  await root.getByRole('button', { name: /^Add The Root Pizza/ }).click();
  await expect(toast(page, 'The Root Pizza')).toBeVisible();
  await root.getByRole('link', { name: 'Configure The Root Pizza' }).click();
  await expect(page).toHaveURL(/configure\/root-pizza/);
});

test('on a phone the carousel can be swiped', async ({ page }) => {
  await page.setViewportSize(PHONE);
  await open(page, 'home');
  const style = await page.locator('.carousel').evaluate(e => { const s = getComputedStyle(e); return [s.overflowX, e.scrollWidth > e.clientWidth]; });
  expect(style).toEqual([expect.stringMatching(/auto|scroll/), true]);
});
