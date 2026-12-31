// US-126 Simulated map with the courier
const { test, expect, track, forward, atShare, open, ADDRESS } = require('./lib');

test('the courier moves over the map', async ({ page }) => {
  test.setTimeout(80_000);
  const foreign = [];
  page.on('request', r => { if (!r.url().startsWith(new URL(page.url() === 'about:blank' ? r.url() : page.url()).origin) && r.url().startsWith('http')) foreign.push(r.url()); });
  const number = await track(page), map = page.getByRole('region', { name: 'Simulated map' }), courier = map.locator('.courier.map-pin');
  await expect(map.locator('.map-pin.dest')).toContainText(ADDRESS.address1 || ADDRESS.line1 || Object.values(ADDRESS)[0]);
  await expect(map.locator('.map-pin.store')).toBeVisible();
  await expect(map.locator('.map-route')).toHaveCount(1);
  await expect(courier).toHaveCount(0);
  await forward(number, 'READY_FOR_DISPATCH');
  await expect(map).toContainText('The live map starts when the courier picks up your order.', { timeout: 5_500 });
  await forward(number, 'OUT_FOR_DELIVERY');
  atShare(number, 0.2, 100);
  await open(page, 'order/' + number);
  const x = () => courier.evaluate(e => parseFloat(e.style.left)), first = await x();
  await expect(courier).toBeVisible();
  expect(await courier.evaluate(e => getComputedStyle(e).transitionDuration)).toContain('1s');
  await page.waitForTimeout(6_000);
  expect(await x()).toBeGreaterThan(first);
  await forward(number, 'DELIVERED');
  await expect.poll(x, { timeout: 6_000 }).toBeCloseTo(await map.locator('.map-pin.dest').evaluate(e => parseFloat(e.style.left)), 0);
  expect(foreign).toEqual([]);
});

test('a pickup has no map with a courier', async ({ page }) => {
  await track(page, { pickup: true });
  await expect(page.locator('.map-route, .map-pin.courier')).toHaveCount(0);
});
