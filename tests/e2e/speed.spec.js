// The timing rules at ten times the speed, in real time and without help from the test
// (US-102 AC2, US-105 AC2, US-109 AC2, US-194 AC6, US-247 AC7, US-265 AC5, US-272 AC2).
const { test, expect, add, open, order, failPayment, orderRow, status, someone, serverLog, ADDRESS } = require('./lib');
const seconds = (number, from, to) => +orderRow(number, `extract(epoch from ${to} - ${from})`);
const until = (number, target, timeout) => expect.poll(() => status(number), { timeout, intervals: [500] }).toBe(target);

test('a delivery runs from the oven to the door by itself', async ({ page }) => {
  await add(page, 'pizzas', 'Inferno Payload');
  const number = await order(page, { contact: someone(), address: { ...ADDRESS, zip: '94105' } });
  await open(page, 'order/' + number);
  await until(number, 'DELIVERED', 90_000);
  await expect(page.locator('main')).toContainText('DEPLOYED //', { timeout: 6_000 });
  expect(seconds(number, 'placedat', 'paidat')).toBeLessThan(2.5);
  const kitchen = seconds(number, 'bakingat', 'readyat');
  expect(kitchen).toBeGreaterThanOrEqual(11.9); expect(kitchen).toBeLessThan(18);
  const trip = seconds(number, 'dispatchedat', 'completedat');
  expect(trip).toBeGreaterThan(16); expect(trip).toBeLessThan(20.5);
});

test('a pickup is collected nine seconds after it is ready', async ({ page }) => {
  await add(page, 'pizzas', 'Inferno Payload');
  const number = await order(page, { contact: someone(), pickup: true });
  await until(number, 'PICKED_UP', 60_000);
  const wait = seconds(number, 'readyat', 'completedat');
  expect(wait).toBeGreaterThan(8.5); expect(wait).toBeLessThan(11.5);
});

test('a gateway timeout takes a second, and an unpaid order goes after a minute', async ({ page }) => {
  await add(page, 'pizzas', 'Inferno Payload');
  const number = await failPayment(page, { card: /0005/ });
  expect(seconds(number, 'placedat', 'failedat')).toBeLessThan(3.5);
  await until(number, 'CANCELLED', 75_000);
  expect(seconds(number, 'failedat', 'cancelledat')).toBeGreaterThan(59);
  expect(seconds(number, 'failedat', 'cancelledat')).toBeLessThan(63);
});

test('simulated customers order about every twelve seconds', async () => {
  const count = () => serverLog('SPAWN MX-').length, before = count();
  await new Promise(r => setTimeout(r, 40_000));
  expect(count() - before).toBeGreaterThanOrEqual(2); expect(count() - before).toBeLessThanOrEqual(5);
});
