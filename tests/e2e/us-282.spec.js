// US-282 Unexpected error (500). /p/fault fails on purpose, see RUN/delivery-notes.md.
const { test, expect, open, serverLog } = require('./lib');

test('an unexpected error shows its incident number, also in the log of the server', async ({ page }) => {
  await open(page, 'fault');
  await expect(page.getByText('SEG_FAULT', { exact: true })).toBeVisible();
  await expect(page.locator('body')).toContainText('ERROR 500');
  const incident = await page.locator('.incident code').innerText();
  expect(incident).toMatch(/^ERR-/);
  await expect.poll(() => serverLog(incident).length).toBeGreaterThan(0);
  await expect(page.locator('.mx-dialog')).toHaveCount(0);
  await page.getByRole('button', { name: 'Try again' }).click(); // the same page fails again, with a new number
  await expect.poll(async () => page.locator('.incident code').innerText({ timeout: 1_000 }).catch(() => incident), { timeout: 15_000 }).not.toBe(incident);
  await page.locator('.err-actions').getByText('RETURN_TO_MAIN').click();
  await expect(page).toHaveURL(/home/);
});
