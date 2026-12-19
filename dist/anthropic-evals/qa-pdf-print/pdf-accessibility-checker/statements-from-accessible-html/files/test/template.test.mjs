import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const html = readFileSync(new URL('../templates/statement.html', import.meta.url), 'utf8');

test('declares the document language', () => {
  assert.match(html, /<html lang="de">/);
});

test('has a title', () => {
  assert.match(html, /<title>[^<]+<\/title>/);
});

test('every image has alt text', () => {
  const imgs = html.match(/<img\b[^>]*>/g) ?? [];
  assert.ok(imgs.length > 0);
  for (const img of imgs) assert.match(img, /\balt="[^"]+"/, img);
});

test('table headers declare their scope', () => {
  const ths = html.match(/<th\b[^>]*>/g) ?? [];
  for (const th of ths) assert.match(th, /scope="(col|row)"/, th);
});
