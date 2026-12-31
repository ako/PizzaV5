// US-097 Delivery preview map
const { test, expect, open, add } = require('./lib');

test('the map shows the destination of a served ZIP code', async ({ page }) => {
  await add(page, 'pizzas', 'Inferno Payload');
  await open(page, 'checkout');
  const map = page.locator('.map-well');
  await expect(map.locator('img[src*="map-sf-dark"]')).toBeVisible();
  await expect(map.locator('.store')).toContainText('MISSION_KITCHEN');
  await expect(map.locator('.dest')).toHaveCount(0);
  await page.locator('#f-zip').fill('94105');
  await expect(map.locator('.dest')).toBeVisible();
  await expect(page.locator('main')).toContainText('2.8 mi');
  const near = await map.locator('.dest').boundingBox();
  await page.locator('#f-zip').fill('94110');
  await expect.poll(async () => (await map.locator('.dest').boundingBox())?.x).not.toBe(near.x);
  await page.locator('#f-zip').fill('94121');
  await expect(map.locator('.dest')).toHaveCount(0);
});
