'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { renderComment } = require('../src/render');
const sample = require('../seed/sample-workspace.json');

for (const [i, comment] of sample.comments.entries()) {
  test(`renders sample comment ${i}`, () => {
    const html = renderComment(comment);
    assert.match(html, /^<article class="comment">/);
    assert.ok(html.includes(comment.author));
  });
}
