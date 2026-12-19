export async function authenticate(request, env) {
  const cookie = request.headers.get('cookie') ?? '';
  const token = /(?:^|;\s*)sid=([^;]+)/.exec(cookie)?.[1];
  if (!token) return null;
  return env.SESSIONS.get(`session:${token}`, 'json');
}
