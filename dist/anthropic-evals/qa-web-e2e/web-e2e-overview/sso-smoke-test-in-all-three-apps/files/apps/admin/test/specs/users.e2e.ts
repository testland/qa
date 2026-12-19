import { browser, $, expect } from '@wdio/globals';

describe('users', () => {
  it('lists users', async () => {
    await browser.url('/users');
    await expect($('h1=Users')).toBeDisplayed();
  });
});
