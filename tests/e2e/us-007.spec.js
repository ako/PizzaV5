// US-007 Storefront footer
const { test, expect, open } = require('./lib');

test('the footer names the store and has only links that work', async ({ page }) => {
  await open(page, 'home');
  const footer = page.locator('.app-footer');
  await expect(footer).toContainText(`© ${new Date().getFullYear()} Git Pizza MxDev — Mission Kitchen · 2140 Folsom Street, San Francisco, CA 94110 · (415) 555-0142`);
  await expect(footer).toContainText('./git-pizza-mxdev --version 1.0.0');
  await expect(footer.getByRole('link')).toHaveText(['menu.ts', 'track.log', 'allergens.md']);
  await footer.getByText('allergens.md').click();
  const dialog = page.getByRole('alertdialog');
  await expect(dialog).toContainText('allergens.md');
  await expect(dialog.locator('.modal-body')).toContainText(/gluten/i);
  await dialog.getByRole('button', { name: 'Close' }).click();
  await expect(dialog).toHaveCount(0);
  await footer.getByText('track.log').click();
  await expect(page).toHaveURL(/lookup/);
  await page.locator('.app-footer').getByText('menu.ts').click();
  await expect(page).toHaveURL(/menu/);
});
