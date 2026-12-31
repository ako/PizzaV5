// US-021 Home hero and terminal intro
const { test, expect, open } = require('./lib');

test('the hero explains the shop and leads to the menu', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Architect Your Perfect Crust');
  const hero = page.locator('.hero');
  await expect(hero.getByRole('img', { name: 'Git Pizza MxDev' })).toBeVisible();
  await expect(hero.locator('p').first()).toContainText('built for engineers');
  await expect(hero.locator('.term-lines > *').last()).toContainText(/ready/i);
  await expect(hero.getByRole('link', { name: /account|log ?in|sign in|role/i })).toHaveCount(0);
  expect(await hero.innerText()).not.toMatch(/99\.9|12k|uptime|nodes/i);
  await hero.getByRole('link', { name: 'Open the menu' }).click();
  await expect(page).toHaveURL(/menu\/pizzas/);
  await expect(page.getByRole('tab', { selected: true })).toContainText('pizzas.json');
});

test('with reduced motion the text is there at once and the cursor is still', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await open(page, 'home');
  await expect(page.locator('.hero .term-lines > *').last()).toBeVisible();
  const motion = await page.locator('.hero .cursor, .hero .typing').evaluateAll(all => all.map(e => { const s = getComputedStyle(e); return s.animationName === 'none' || parseFloat(s.animationDuration) < 0.01 || s.animationIterationCount === '1'; }));
  expect(motion).toEqual([true, true]);
});
