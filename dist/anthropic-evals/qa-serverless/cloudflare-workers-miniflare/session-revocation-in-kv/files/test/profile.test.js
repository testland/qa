import test from 'node:test';
import assert from 'node:assert/strict';
import worker from '../src/index.js';
import { fakeKV } from './kv.js';

const env = () => ({
  SESSIONS: fakeKV({
    'session:s1': JSON.stringify({ sid: 's1', userId: 'u1' }),
    'user-sessions:u1': JSON.stringify(['s1']),
  }),
});

const get = (path, sid) =>
  new Request(`https://accounts.example${path}`, { headers: sid ? { cookie: `sid=${sid}` } : {} });

test('profile needs a session', async () => {
  assert.equal((await worker.fetch(get('/api/profile'), env())).status, 401);
});

test('profile returns the user', async () => {
  const res = await worker.fetch(get('/api/profile', 's1'), env());
  assert.deepEqual(await res.json(), { userId: 'u1' });
});
