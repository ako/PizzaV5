// US-289 No technical details exposed
const { test, expect, open } = require('./lib');
const TECHNICAL = /com\.mendix|microflow|nanoflow|exception|at [\w.]+\(\w+\.java|Storefront\.|Ordering\.|Simulation\.|Catalog\.|xpath|SELECT .* FROM "|\/root\/|\/home\/|mendix/i;

test('error pages show themed text only', async ({ page }) => {
  const traces = {};
  for (const path of ['account', 'fault', 'track/nothing', 'order/MX-1', 'account', 'fault']) {
    await open(page, path);
    if (path === 'fault') await expect(page.getByText('SEG_FAULT', { exact: true })).toBeVisible();
    const text = await page.locator('body').innerText();
    expect(text.replace(/SELECT \* FROM pizzas/g, ''), path).not.toMatch(TECHNICAL);
    await expect(page.locator('.mx-dialog, .modal-dialog')).toHaveCount(0);
    const trace = page.locator('[data-trace]');
    if (await trace.count()) { const now = await trace.textContent(); expect(traces[path] ?? now).toBe(now); traces[path] = now; }
  }
  expect(Object.keys(traces).length).toBeGreaterThanOrEqual(2);
});

test('the server does not tell more than the page', async ({ page }) => {
  await open(page, 'home');
  const answers = [];
  page.on('response', async r => { if (r.url().includes('/xas/')) answers.push(await r.text().catch(() => '')); });
  await open(page, 'fault');
  await page.waitForTimeout(500);
  expect(answers.join('\n')).not.toMatch(/stacktrace|java\.|\.java:|SQLException/i);
});
