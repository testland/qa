export async function authenticate(request, env) {
  const sid = /(?:^|;\s*)sid=([^;]+)/.exec(request.headers.get('cookie') ?? '')?.[1];
  if (!sid) return null;
  if (await env.SESSIONS.get(`revoked:${sid}`)) return null;
  return env.SESSIONS.get(`session:${sid}`, 'json');
}

export async function revokeAll(env, userId, exceptSid) {
  const index = (await env.SESSIONS.get(`user-sessions:${userId}`, 'json')) ?? [];
  await Promise.all(
    index
      .filter((sid) => sid !== exceptSid)
      .map((sid) => env.SESSIONS.put(`revoked:${sid}`, '1', { expirationTtl: 60 * 60 * 24 * 30 })),
  );
}
