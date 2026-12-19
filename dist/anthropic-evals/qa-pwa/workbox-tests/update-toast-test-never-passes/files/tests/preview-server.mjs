import http from 'node:http';
import { readFile } from 'node:fs/promises';

let buildId = 'build-a';

http.createServer(async (req, res) => {
  if (req.method === 'POST' && req.url.startsWith('/__test/build/')) {
    buildId = req.url.split('/').pop();
    return res.end(buildId);
  }
  if (req.url === '/sw.js') {
    const src = await readFile('dist/sw.js', 'utf8');
    res.setHeader('Content-Type', 'text/javascript');
    res.setHeader('Cache-Control', 'no-store');
    return res.end(src.replace('__BUILD_ID__', buildId));
  }
  const path = req.url === '/' ? '/index.html' : req.url;
  try {
    const body = await readFile(`dist${path}`);
    res.setHeader('Content-Type', path.endsWith('.js') ? 'text/javascript' : 'text/html');
    res.end(body);
  } catch {
    res.statusCode = 404;
    res.end();
  }
}).listen(4173);
