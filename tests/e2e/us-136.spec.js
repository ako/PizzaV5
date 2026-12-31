// US-136 Lookup abuse protection
const { test, expect, open, lookup, settled, db } = require('./lib');

test('the sixth attempt is refused for ten minutes', async ({ page }) => {
  const alert = page.locator('main').getByRole('alert'), email = `wrong-${Date.now()}@example.com`;
  await lookup(page, 'MX-1014', email);
  await expect(alert).toBeVisible();
  for (let i = 0; i < 4; i++) { await page.getByRole('button', { name: 'Find order' }).click(); await settled(page); }
  await expect(alert).not.toContainText('Too many attempts');
  await lookup(page, 'MX-1014');
  await expect(alert).toContainText('Too many attempts. Try again in 10 minutes.');
  await expect(page).toHaveURL(/lookup/);
  db(`update "ordering$guestsession" set lookuplockeduntil = now() at time zone 'utc' - interval '1 second', firstfailedlookupat = now() at time zone 'utc' - interval '11 minutes' where lookuplockeduntil > now() at time zone 'utc'`); // ten minutes go by
  await lookup(page, 'MX-1014');
  await expect(page).toHaveURL(/order\/MX-1014/);
});
