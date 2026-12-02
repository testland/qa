import type { APIRequestContext } from '@playwright/test';

export type TestAccount = { email: string; password: string };

// Test environments only. Creates a verified account with default settings
// (display name "QA Shopper", timezone UTC, weekly digest on).
export async function createTestUser(request: APIRequestContext, label: string): Promise<TestAccount> {
  const res = await request.post('/api/test-support/users', { data: { label } });
  if (!res.ok()) throw new Error(`createTestUser failed: ${res.status()}`);
  return res.json();
}
