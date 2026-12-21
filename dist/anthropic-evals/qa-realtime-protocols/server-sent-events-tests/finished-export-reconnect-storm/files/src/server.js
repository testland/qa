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
