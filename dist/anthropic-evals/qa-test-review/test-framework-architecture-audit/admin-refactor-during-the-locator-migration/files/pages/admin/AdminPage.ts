import { AuthedPage } from '../AuthedPage';

export abstract class AdminPage extends AuthedPage {
  async openSection(name: string) {
    await this.page.getByTestId(`admin-nav-${name}`).click();
  }
}
