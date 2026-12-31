// Times the main steps of a guest, for `mxcli report performance`. See README.md.
// Every step runs six times; the first is the warm-up and is not counted.
const fs = require('fs');
const { chromium } = require('playwright');
const { open, settled, add, order, someone, watch } = require('../e2e/lib');
const LOG = process.env.MXCLI_JOURNEY_LOG || 'steps.jsonl', RUNS = 6;
const put = o => fs.appendFileSync(LOG, JSON.stringify(o) + '\n');
(async () => {
  put({ meta: true, database: process.env.PERF_DATABASE || 'demo data', notes: ['Chromium and the app share one machine'] });
  const browser = await chromium.launch();
  for (let run = 0; run < RUNS; run++) {
    const page = await browser.newPage({ baseURL: process.env.BASE_URL || 'http://127.0.0.1:8080', viewport: { width: 1440, height: 900 } });
    const traffic = watch(page);
    const step = async (name, act) => {
      const start = Date.now(); await act(); await settled(page);
      const end = Math.max(start, traffic.last); // when the last answer came in
      put({ journey: 'Order a pizza', step: name, run, start: new Date(start).toISOString(), end: new Date(end).toISOString(), browserMs: end - start, status: 'passed' });
    };
    await step('home', () => open(page, 'home'));
    await step('menu', () => open(page, 'menu/pizzas'));
    await step('search', () => open(page, 'search/mushroom'));
    await step('configurator', () => open(page, 'configure/inferno-payload'));
    await step('choose a size', () => page.getByRole('radiogroup', { name: 'Size' }).getByRole('radio', { name: /large/i }).click());
    await step('menu and add to cart', () => add(page, 'drinks', 'Mate Compiler Tonic'));
    await add(page, 'pizzas', 'Inferno Payload');
    await step('checkout', () => open(page, 'checkout'));
    let number, contact = someone();
    await step('fill in, order and pay', async () => { number = await order(page, { contact }); });
    await step('track the order', () => open(page, 'order/' + number));
    await step('receipt', () => open(page, 'receipt/' + number));
    await step('find an order', async () => {
      await open(page, 'lookup'); await page.locator('#f-order').fill(number.replace('MX-', '')); await page.locator('#f-email').fill(contact.email);
      await page.getByRole('button', { name: 'Find order' }).click(); await page.locator('.pipeline').waitFor();
    });
    if (traffic.token) await page.context().request.post('/xas/', { headers: { 'x-csrf-token': traffic.token }, data: { action: 'logout', params: {} } }).catch(() => {});
    await page.context().close();
  }
  await browser.close();
})().catch(e => { console.error(e); process.exit(1); });
