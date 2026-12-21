import http from 'node:http';

// bus: an EventEmitter that emits (topic, payload) on 'update'.
export function createStreamServer(bus) {
  return http.createServer((req, res) => {
    const topic = /^\/api\/stream\/([\w-]+)$/.exec(req.url)?.[1];
    if (!topic) {
      res.writeHead(404).end();
      return;
    }
    res.writeHead(200, { 'content-type': 'text/event-stream', 'cache-control': 'no-cache' });
    res.write(': connected\n\n');
    const onUpdate = (t, payload) => {
      if (t === topic) res.write(`data: ${JSON.stringify(payload)}\n\n`);
    };
    bus.on('update', onUpdate);
    req.on('close', () => bus.off('update', onUpdate));
  });
}
