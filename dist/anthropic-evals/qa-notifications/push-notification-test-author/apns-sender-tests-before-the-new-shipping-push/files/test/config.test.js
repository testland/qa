'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { loadConfig } = require('../src/config');

test('development overrides the database and keeps shared settings', () => {
  const cfg = loadConfig('development');
  assert.equal(cfg.db.url, 'postgres://orders@localhost/orders');
  assert.equal(cfg.apns.topic, 'com.example.shop');
});
