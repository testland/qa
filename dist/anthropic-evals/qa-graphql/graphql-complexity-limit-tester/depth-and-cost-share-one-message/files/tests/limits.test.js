import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildServer } from '../src/server.js';

const server = buildServer();

test('abusive query is refused', async () => {
  const query = `{
    search(term: "a", first: 50) { name related(first: 20) { name brand {
      products(first: 20) { name reviews(first: 20) { body author {
        reviews(first: 20) { rating author { name } } } } } } } }
  }`;
  const res = await server.executeOperation({ query });
  assert.equal(res.body.singleResult.errors?.[0].extensions.code, 'BAD_USER_INPUT');
});

test('product page query still works', async () => {
  const query = `{ product(id: "p1") { name price brand { name }
    reviews(first: 5) { rating body author { name } } } }`;
  const res = await server.executeOperation({ query });
  assert.equal(res.body.singleResult.errors, undefined);
  assert.equal(res.body.singleResult.data.product.reviews.length, 5);
});
