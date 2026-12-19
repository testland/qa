// Session tokens are opaque ids issued by the login service.
const SESSIONS = new Map([
  ['tok_dana', { userId: 'u_dana', revoked: false }],
  ['tok_lee_old', { userId: 'u_lee', revoked: true }],
]);

export async function verifyToken(token) {
  const session = token ? SESSIONS.get(token) : undefined;
  if (!session || session.revoked) return null;
  return { id: session.userId };
}
