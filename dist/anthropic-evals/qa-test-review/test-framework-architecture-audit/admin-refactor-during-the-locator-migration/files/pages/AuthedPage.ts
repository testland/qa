import { BasePage } from './BasePage';

export abstract class AuthedPage extends BasePage {
  async signOut() {
    await this.page.getByRole('button', { name: 'Account menu' }).click();
    await this.page.getByRole('menuitem', { name: 'Sign out' }).click();
  }
}
