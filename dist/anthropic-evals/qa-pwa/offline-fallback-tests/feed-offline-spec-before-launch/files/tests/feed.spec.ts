import { test, expect } from '@playwright/test';

test('feed shows the posts from the server', async ({ page, request }) => {
  await request.post('/__test/feed', {
    data: { items: [{ id: 'a1', title: 'Ferry timetable changes' }] },
  });
  await page.goto('/feed');
  await expect(page.getByTestId('feed-item')).toHaveCount(1);
});
