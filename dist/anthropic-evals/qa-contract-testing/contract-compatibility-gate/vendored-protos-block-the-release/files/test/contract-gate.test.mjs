import test from 'node:test';
import assert from 'node:assert/strict';
import { fromBuf, fromOasdiff, decide } from '../scripts/contract-gate.mjs';

test('every buf finding is a blocker', () => {
  const records = fromBuf('{"path":"proto/acme/billing/v1/invoice.proto","start_line":12,"type":"FIELD_NO_DELETE","message":"x"}\n');
  assert.equal(decide(records).verdict, 'no-go');
});

test('an oasdiff warning is reported but does not block', () => {
  const result = decide(fromOasdiff([{ id: 'request-parameter-removed', level: 2, operation: 'GET', path: '/v1/invoices' }]));
  assert.equal(result.verdict, 'go');
  assert.equal(result.warnings.length, 1);
});
