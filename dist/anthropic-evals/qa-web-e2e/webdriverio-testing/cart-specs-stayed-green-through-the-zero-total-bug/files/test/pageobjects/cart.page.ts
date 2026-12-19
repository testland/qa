import { browser, $, $$, expect } from '@wdio/globals';

class CartPage {
  get total() { return $('[data-test=total]'); }
  get lines() { return $$('[data-test=cart-line]'); }
  get discountInput() { return $('#discount'); }

  async open(fixture: string) {
    await browser.url(`/cart?fixture=${fixture}`);
  }

  async expectTotal(text: string) {
    expect(this.total).toHaveText(text);
  }

  async applyDiscount(code: string) {
    await this.discountInput.setValue(code);
    $('button=Apply').click();
  }
}

export default new CartPage();
