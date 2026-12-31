// US-112 Random payment failure rate
const { test, expect, db } = require('./lib');

test('approving cards never fail, failing cards never succeed', async () => {
  const wrong = where => db(`select count(*) from "ordering$paymentattempt" where ${where}`);
  expect(wrong(`status = 'FAILED' and (testcard is null or testcard in ('VISA_4242', 'MASTERCARD_4444'))`)).toBe('0');
  expect(wrong(`status in ('SUCCEEDED', 'REFUNDED') and testcard in ('VISA_0002', 'VISA_9995', 'AMEX_0005')`)).toBe('0');
  expect(wrong(`status = 'FAILED' and failurecode <> case testcard when 'VISA_0002' then 'DECLINED' when 'VISA_9995' then 'INSUFFICIENT_FUNDS' else 'GATEWAY_TIMEOUT' end`)).toBe('0');
});
