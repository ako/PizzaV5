// US-132 Pickup tracking
const { test, expect, track, forward, orderRow } = require('./lib');

test('a pickup from oven to counter', async ({ page }) => {
  test.setTimeout(80_000);
  const number = await track(page, { pickup: true }), main = page.locator('main');
  await expect(main).toContainText('2140 Folsom Street');
  await expect(main).toContainText(/READY_AT\s*~\d\d:\d\d/);
  await forward(number, 'READY_FOR_PICKUP');
  await expect(main).toContainText('Ready at the counter: 2140 Folsom Street', { timeout: 5_500 });
  await expect(main).toContainText(`Show your commit hash #${orderRow(number, 'commithash').replace('#', '')} at the counter.`);
  await expect(main.locator('.pipe-step[aria-current="step"]')).toContainText('READY_TO_PULL');
  await forward(number, 'PICKED_UP');
  await expect(main).toContainText(/PULLED \/\/ Picked up at \d\d:\d\d\. Enjoy your build!/, { timeout: 5_500 });
  await expect(main.locator('.pipe-step.done')).toHaveCount(5);
});
