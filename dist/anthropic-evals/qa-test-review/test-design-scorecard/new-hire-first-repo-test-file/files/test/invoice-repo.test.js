'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { openTestDb } = require('./helpers/test-db');
const { InvoiceRepo } = require('../src/invoice-repo');

let db;
let repo;

test.beforeEach(async () => {
  db = await openTestDb();
  repo = new InvoiceRepo(db);
});

test.afterEach(async () => {
  await db.drop();
});

test('save 1', async () => {
  const id = await repo.create({ customer: 'ACME-17', currency: 'EUR' });

  await repo.addLine(id, { description: 'Widget', quantity: 3, unitPrice: 12.5 });

  const invoice = await repo.get(id);
  assert.equal(invoice.lines.length, 1);
  assert.equal(invoice.lines[0].amount, 37.5);
  assert.equal(invoice.subtotal, 37.5);
});

test('save 2', async () => {
  const id = await repo.create({ customer: 'ACME-17', currency: 'EUR' });
  await repo.addLine(id, { description: 'Widget', quantity: 3, unitPrice: 12.5 });
  await repo.addLine(id, { description: 'Gadget', quantity: 1, unitPrice: 9.99 });
  await repo.applyDiscount(id, 0.1);
  assert.equal((await repo.get(id)).total, 42.74);
  await repo.finalize(id);
  assert.equal((await repo.get(id)).status, 'final');
  await assert.rejects(
    repo.addLine(id, { description: 'Late fee', quantity: 1, unitPrice: 5 }),
    /finalized/,
  );
});

test('applyDiscount caps the rate at 50 percent', async () => {
  const quantity = 3;
  const unitPrice = 12.5;
  const id = await repo.create({ customer: 'ACME-17', currency: 'EUR' });
  await repo.addLine(id, { description: 'Widget', quantity, unitPrice });

  await repo.applyDiscount(id, 0.8);

  const invoice = await repo.get(id);
  assert.equal(invoice.total, quantity * unitPrice * 0.5);
});
