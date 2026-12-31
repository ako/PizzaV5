// US-043 Choose the crust (core_kernel)
const { test, expect, configure, settled } = require('./lib');

test('five crusts, those that do not fit the size are disabled', async ({ page }) => {
  const c = await configure(page, 'root-pizza');
  const crusts = page.getByRole('radiogroup', { name: 'crust' }).getByRole('radio');
  await expect(crusts).toHaveCount(5);
  await expect(crusts).toHaveText([/Neapolitan Core.*neapolitan_core/s, /./, /sourdough_build.*\+\$1\.50/s, /cheese_stuffed.*\+\$2\.50/s, /gluten_free_fork.*10" only/s]);
  await expect(crusts.nth(4)).toBeDisabled();
  await expect(crusts.nth(4)).toContainText('10" only');
  await crusts.nth(2).click();
  await expect(c.price).toHaveText('$16.49');
  await expect(page.getByRole('radiogroup', { name: 'crust' }).locator('[aria-checked="true"]')).toHaveCount(1);
  await settled(page); // the list is drawn again with the new price
  const [on, off] = await Promise.all([crusts.nth(2), crusts.nth(0)].map(e => e.evaluate(x => { const s = getComputedStyle(x); return [s.backgroundColor, s.borderTopColor, parseFloat(s.borderTopWidth) + (/inset|0px 0px 0px 1px/.test(s.boxShadow) ? 1 : 0)]; })));
  expect(on[0]).not.toBe(off[0]); expect(on[1]).not.toBe(off[1]); expect(on[2]).toBe(2);
  await c.size('Small').click();
  await expect(crusts.nth(4)).toContainText('+$3.00');
  await expect(crusts.nth(3)).toBeDisabled();
  await expect(crusts.nth(3)).toContainText('Medium & Large only');
});

test('the crust of the calzone is fixed', async ({ page }) => {
  await configure(page, 'calzone-container');
  await expect(page.locator('main')).toContainText('Crust is fixed for this module: Neapolitan Core');
  await expect(page.getByRole('radiogroup', { name: 'crust' })).toHaveCount(0);
});
