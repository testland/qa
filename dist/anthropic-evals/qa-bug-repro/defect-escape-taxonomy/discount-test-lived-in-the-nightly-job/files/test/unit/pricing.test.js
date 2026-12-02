'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { tierDiscount } = require('../../src/pricing');

test('no tier below 200', () => assert.equal(tierDiscount(199.99), 0));
test('5% tier from 200', () => assert.equal(tierDiscount(200), 10));
test('10% tier from 500', () => assert.equal(tierDiscount(500), 50));
