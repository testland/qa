import http from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join } from 'node:path';

const types = { '.html': 'text/html', '.js': 'text/javascript' };
const orders = [
  { id: 'SO-1041', customer: 'Dockside Supply', lines: 4 },
  { id: 'SO-1042', customer: 'Northpier Marine', lines: 1 },
  { id: 'SO-1043', customer: 'Gull Bay Traders', lines: 7 },
];

http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://localhost');
  if (url.pathname === '/api/orders') {
    res.setHeader('Content-Type', 'application/json');
    return res.end(JSON.stringify(orders));
  }
  const file = url.pathname === '/' ? 'index.html' : url.pathname.slice(1);
  try {
    const body = await readFile(join('public', file));
    res.setHeader('Content-Type', types[extname(file)] ?? 'application/octet-stream');
    res.end(body);
  } catch {
    res.statusCode = 404;
    res.end('not found');
  }
}).listen(4173);
