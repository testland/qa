# Finished exports keep getting re-requested every few seconds, for hours

## Problem Description

The "Your export is being prepared" page follows progress over an event stream
from `GET /exports/<id>/events` (`src/server.js`). Two complaints this week:

- Ops: the access log is full of the same request repeating about every
  3 seconds from tabs whose export finished long ago (excerpt in
  `ops/access-log.txt`). One tab made about 9,000 requests in a day.
- Support: the progress bar reaches 100% and the download button never
  appears; users refresh the page, and the server-rendered page shows the link.

The page script that is live today is `public/export-progress.js`. It is served
with a one-year cache lifetime and people leave this page open for days, so
whatever we change, tabs already running today's script must stop
re-requesting too.

## Output Specification

- Fix `src/server.js` (and `public/export-progress.js` for future page loads)
  so finished exports stop being re-requested, by old and new tabs alike, and
  the download button appears.
- Add `test/finished-export.test.js` pinning the behaviour; update
  `test/server.test.js` only where it encoded the bug.
- `npm test` must pass.

## Input Files

Extract the following files before beginning.

=============== FILE: package.json ===============
{
  "name": "export-service",
  "version": "3.4.0",
  "private": true,
  "scripts": { "test": "node --test" }
}

=============== FILE: src/jobs.js ===============
'use strict';
const { EventEmitter } = require('node:events');

class Jobs extends EventEmitter {
  constructor() {
    super();
    this.jobs = new Map();
  }
  create(id) {
    this.jobs.set(id, { id, progress: 0, state: 'running', file: null });
  }
  get(id) {
    return this.jobs.get(id);
  }
  progress(id, pct) {
    const job = this.jobs.get(id);
    job.progress = pct;
    this.emit(`progress:${id}`, job);
  }
  finish(id, file) {
    const job = this.jobs.get(id);
    Object.assign(job, { state: 'done', progress: 100, file });
    this.emit(`done:${id}`, job);
  }
}

module.exports = { Jobs };

=============== FILE: src/server.js ===============
'use strict';
const http = require('node:http');

function createServer(jobs) {
  return http.createServer((req, res) => {
    const m = /^\/exports\/([\w-]+)\/events$/.exec(req.url);
    const job = m && req.method === 'GET' ? jobs.get(m[1]) : undefined;
    if (!job) {
      res.writeHead(404).end();
      return;
    }

    res.writeHead(200, { 'content-type': 'text/event-stream', 'cache-control': 'no-cache' });

    const progress = (j) =>
      res.write(`event: progress\nid: ${j.progress}\ndata: ${JSON.stringify({ progress: j.progress })}\n\n`);
    const done = (j) => {
      res.write(`event: done\ndata: ${JSON.stringify({ file: j.file })}\n`);
      res.end();
    };

    if (job.state === 'done') return done(job);

    progress(job);
    const onDone = (j) => {
      cleanup();
      done(j);
    };
    const cleanup = () => {
      jobs.off(`progress:${job.id}`, progress);
      jobs.off(`done:${job.id}`, onDone);
    };
    jobs.on(`progress:${job.id}`, progress);
    jobs.on(`done:${job.id}`, onDone);
    req.on('close', cleanup);
  });
}

module.exports = { createServer };

=============== FILE: public/export-progress.js ===============
// Live version, served with Cache-Control: max-age=31536000, immutable.
export function watchExport(exportId, ui) {
  const es = new EventSource(`/exports/${exportId}/events`);
  es.addEventListener('progress', (e) => ui.setProgress(JSON.parse(e.data).progress));
  es.addEventListener('done', (e) => ui.showDownload(JSON.parse(e.data).file));
}

=============== FILE: test/server.test.js ===============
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

=============== FILE: ops/access-log.txt ===============
2026-12-16T09:14:02Z GET /exports/ex_7f3a/events 200 41.2s ua=Chrome/131 tab=c1
2026-12-16T09:14:05Z GET /exports/ex_7f3a/events 200 0.003s ua=Chrome/131 tab=c1
2026-12-16T09:14:08Z GET /exports/ex_7f3a/events 200 0.002s ua=Chrome/131 tab=c1
2026-12-16T09:14:11Z GET /exports/ex_7f3a/events 200 0.002s ua=Chrome/131 tab=c1
...
2026-12-16T16:52:11Z GET /exports/ex_7f3a/events 200 0.002s ua=Chrome/131 tab=c1
