// US-051 Unavailable options and ingredients
const { test, expect, configure } = require('./lib');

test('jalapeños are sold out as an extra and left out of the recipe', async ({ page }) => {
  const c = await configure(page, 'inferno-payload');
  await expect(c.extra('fresh_jalape').or(c.extra('jalapeno'))).toBeDisabled();
  await expect(c.extra('jalapeno')).toContainText('SOLD_OUT');
  await expect(c.recipe(/fresh jalapeños/i)).toContainText('SOLD_OUT');
  expect((await c.manifest()).unlinked).toContain('jalapeno');
  await c.commit.click();
  await expect(page.locator('.app-header .count-bubble')).toHaveText('1');
});
