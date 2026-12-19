'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { renderProfile } = require('../src/profile-page');

test('profile page is cacheable at the edge and tagged with the user', () => {
  const page = renderProfile({ id: 42, name: 'Ada', bio: 'hello' });
  assert.equal(page.headers['Cache-Control'], 'public, max-age=60, s-maxage=3600');
  assert.ok(page.headers['Cache-Tag'].includes('user-42'));
});
