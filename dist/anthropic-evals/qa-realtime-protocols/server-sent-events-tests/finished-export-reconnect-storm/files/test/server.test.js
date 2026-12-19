'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const { createServer } = require('../src/server');
const { Jobs } = require('../src/jobs');

function stream(port, path, onFirstChunk = () => {}) {
  return new Promise((resolve, reject) => {
    http.get({ port, path }, (res) => {
      let body = '';
      let first = true;
      res.setEncoding('utf8');
      res.on('data', (chunk) => {
        body += chunk;
        if (first) { first = false; onFirstChunk(); }
      });
      res.on('end', () => resolve({ status: res.statusCode, headers: res.headers, body }));
    }).on('error', reject);
  });
}

async function start(t, jobs) {
  const server = createServer(jobs);
  await new Promise((r) => server.listen(0, r));
  t.after(() => server.close());
  return server.address().port;
}

test('streams progress, then done', async (t) => {
  const jobs = new Jobs();
  jobs.create('ex_1');
  const port = await start(t, jobs);

  const res = await stream(port, '/exports/ex_1/events', () => {
    jobs.progress('ex_1', 40);
    jobs.finish('ex_1', 'ex_1.csv');
  });

  assert.equal(res.status, 200);
  assert.match(res.headers['content-type'], /^text\/event-stream/);
  assert.match(res.body, /event: progress\nid: 40\ndata: {"progress":40}\n\n/);
  assert.match(res.body, /event: done\ndata: {"file":"ex_1.csv"}/);
});

test('unknown export is 404', async (t) => {
  const port = await start(t, new Jobs());
  const res = await stream(port, '/exports/nope/events');
  assert.equal(res.status, 404);
});
