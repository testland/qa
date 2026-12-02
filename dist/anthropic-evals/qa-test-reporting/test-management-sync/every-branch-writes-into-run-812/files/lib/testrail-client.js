'use strict';

function createClient({ host, user, apiKey }) {
  const auth = Buffer.from(`${user}:${apiKey}`).toString('base64');
  async function call(method, path, body) {
    const res = await fetch(`${host}/index.php?/api/v2/${path}`, {
      method,
      headers: { Authorization: `Basic ${auth}`, 'Content-Type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    if (!res.ok) throw new Error(`TestRail ${method} ${path} -> ${res.status}`);
    return res.json();
  }
  return { get: (path) => call('GET', path), post: (path, body) => call('POST', path, body) };
}

module.exports = { createClient };
