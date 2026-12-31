// US-114 Simulated customers pay through the same gateway
const { test, expect, db, serverLog } = require('./lib');

test('simulated orders are paid at the first attempt', async () => {
  const spawned = serverLog('SPAWN MX-').map(l => l.match(/SPAWN (MX-\d+)/)[1]);
  const query = `select count(*) from "ordering$pizzaorder" where source = 'SIMULATOR' and not isseed and `;
  expect(Number(db(query + `paymentstatus = 'PAID'`))).toBeGreaterThan(0);
  expect(db(query + `status in ('PAYMENT_FAILED')`)).toBe('0');
  const paid = serverLog('PAYMENT_PENDING -> QUEUED by sim/payment-gateway').join('\n'), failed = serverLog('PAYMENT_PENDING -> PAYMENT_FAILED').join('\n');
  for (const number of spawned.slice(0, -1)) { expect(paid).toContain(number + ' '); expect(failed).not.toContain(number + ' '); }
  expect(db(`select count(*) from "ordering$paymentattempt" a join "ordering$pizzaorder" o on o.id = a."ordering$paymentattempt_pizzaorder" where o.source = 'SIMULATOR' and a.attemptnumber > 1`)).toBe('0');
});
