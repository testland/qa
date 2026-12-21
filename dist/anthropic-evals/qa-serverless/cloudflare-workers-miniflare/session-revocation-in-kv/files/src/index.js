import { authenticate, revokeAll } from './sessions.js';

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const session = await authenticate(request, env);
    if (!session) return Response.json({ error: 'unauthorized' }, { status: 401 });

    if (url.pathname === '/api/sessions/revoke-all' && request.method === 'POST') {
      await revokeAll(env, session.userId, session.sid);
      return Response.json({ ok: true });
    }
    if (url.pathname === '/api/profile') {
      return Response.json({ userId: session.userId });
    }
    return Response.json({ error: 'not_found' }, { status: 404 });
  },
};
