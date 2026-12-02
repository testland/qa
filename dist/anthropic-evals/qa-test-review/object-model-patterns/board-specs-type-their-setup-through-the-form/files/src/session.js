export function createSession() {
  let user = null;
  const listeners = new Set();
  return {
    user: () => user,
    // Called by the sign-in form after the API accepts the credentials.
    start(profile) { user = profile; listeners.forEach((fn) => fn()); },
    onChange(fn) { listeners.add(fn); },
  };
}
