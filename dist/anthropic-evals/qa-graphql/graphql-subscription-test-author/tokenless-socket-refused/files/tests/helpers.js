export async function waitFor(check, { timeoutMs = 2000, everyMs = 10 } = {}) {
  const until = Date.now() + timeoutMs;
  while (!check()) {
    if (Date.now() > until) throw new Error('waitFor timed out');
    await new Promise((resolve) => setTimeout(resolve, everyMs));
  }
}
