import http from 'node:http';
import { readFile } from 'node:fs/promises';

let version = 1;

http.createServer(async (req, res) => {
  if (req.method === 'POST' && req.url.startsWith('/__test/sw-version/')) {
    version = Number(req.url.split('/').pop());
    return res.end(String(version));
  }
  if (req.url === '/sw.js') {
    const src = await readFile('public/sw.js', 'utf8');
    res.setHeader('Content-Type', 'text/javascript');
    res.setHeader('Cache-Control', 'no-store');
    return res.end(src.replace('__SW_VERSION__', String(version)));
  }
  const file = req.url === '/app.js' ? 'public/app.js' : 'public/index.html';
  res.setHeader('Content-Type', file.endsWith('.js') ? 'text/javascript' : 'text/html');
  res.end(await readFile(file));
}).listen(4173);
