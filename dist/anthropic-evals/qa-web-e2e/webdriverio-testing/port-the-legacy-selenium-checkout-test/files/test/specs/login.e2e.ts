import { browser, $, expect } from '@wdio/globals';

describe('login', () => {
  it('signs in with valid credentials', async () => {
    await browser.url('/login');
    await $('#email').setValue('shopper@example.test');
    await $('#password').setValue('Shopper-pass-1');
    await $('button=Sign in').click();
    await expect($('[data-test=account-name]')).toHaveText('Shopper');
  });
});
