import { Page } from '@playwright/test';
import { ConfirmationPage } from './ConfirmationPage';

export class CheckoutPage {
  constructor(private readonly page: Page) {}

  async chooseStandardShipping() {
    await this.page.getByLabel('Standard (3-5 days)').check();
    await this.page.waitForTimeout(1500); // shipping quote recalculates
  }

  async payWithCard(cardNumber: string) {
    await this.page.getByLabel('Card number').fill(cardNumber);
    await this.page.getByRole('button', { name: 'Pay now' }).click({ timeout: 20_000 });
    return new ConfirmationPage(this.page);
  }

  async promoApplied() {
    return this.page.getByRole('status').isVisible();
  }
}
