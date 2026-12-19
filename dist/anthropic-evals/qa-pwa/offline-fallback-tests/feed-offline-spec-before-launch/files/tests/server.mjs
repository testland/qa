import http from 'node:http';
import { readFile } from 'node:fs/promises';

let feed = { items: [{ id: 'a1', title: 'Ferry timetable changes' }], delayMs: 0 };
const files = { '/feed': 'public/feed.html', '/feed.js': 'public/feed.js', '/sw.js': 'public/sw.js' };

http.createServer(async (req, res) => {
  if (req.method === 'POST' && req.url === '/__test/feed') {
    let body = '';
    for await (const chunk of req) body += chunk;
    feed = { delayMs: 0, ...JSON.parse(body) };
    return res.end('ok');
  }
  if (req.url === '/api/feed') {
    await new Promise((r) => setTimeout(r, feed.delayMs));
    res.setHeader('Content-Type', 'application/json');
    return res.end(JSON.stringify(feed.items));
  }
  const file = files[req.url];
  if (!file) { res.statusCode = 404; return res.end('not found'); }
  res.setHeader('Content-Type', req.url.endsWith('.js') ? 'text/javascript' : 'text/html');
  res.end(await readFile(file));
}).listen(4173);
