import { browser, $, expect } from '@wdio/globals';

describe('web login', () => {
  it('shows the sign-in form', async () => {
    await browser.url('/login');
    await expect($('button=Sign in')).toBeDisplayed();
  });
});
