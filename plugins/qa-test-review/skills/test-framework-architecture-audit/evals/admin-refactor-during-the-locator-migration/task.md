# Audit the Playwright framework's structure before next sprint's admin refactor

## Problem Description

Next sprint we refactor the admin area's tests, and before anyone starts I want
an audit of how the Playwright + TypeScript framework is structured: what is
wrong, how serious each thing is, and the order to fix things in.

Rather than paste 64 spec files, I've included the conventions doc, the
docs folder, the page-object class declarations, and two summaries our scripts
produce: locator lookups per area, and spec file names.

## Output Specification

Write `audit/framework-audit.md` with the findings, their evidence, and a fix
order. Do not change any existing file.

## Input Files

Extract the following files before beginning.

=============== FILE: docs/test-conventions.md ===============
# Test conventions

1. Locate elements by role and accessible name (`getByRole`, `getByLabel`).
2. Page objects extend `BasePage` directly. Pages behind sign-in extend
   `AuthedPage`, which extends `BasePage` and owns the session header. That
   one extra level was agreed in the October design review and is the only
   one allowed.
3. Spec files end in `.spec.ts`.

=============== FILE: docs/migrations/role-locators.md ===============
# Migration: data-testid to role locators

Started 2026-09-08. Owner: web QA guild. Target: complete by 2027-03-31.
One area per sprint, in this order:

| Area | Status |
|---|---|
| cart | done (2026-09) |
| search | done (2026-10) |
| checkout | in progress |
| account | not started |
| admin | not started |

=============== FILE: reports/locator-counts.txt ===============
# element lookups per area: data-testid / role-or-label
cart        0 / 18
search      0 / 12
checkout    9 / 7
account    22 / 0
admin      15 / 0
total      46 / 37

=============== FILE: reports/spec-files.txt ===============
64 spec files
61 match *.spec.ts
 3 match *.test.ts:
   tests/admin/legacy-export.test.ts
   tests/admin/audit-log.test.ts
   tests/account/avatar.test.ts

=============== FILE: pages/BasePage.ts ===============
import { Page } from '@playwright/test';

export abstract class BasePage {
  constructor(protected readonly page: Page) {}
}

=============== FILE: pages/AuthedPage.ts ===============
import { BasePage } from './BasePage';

export abstract class AuthedPage extends BasePage {
  async signOut() {
    await this.page.getByRole('button', { name: 'Account menu' }).click();
    await this.page.getByRole('menuitem', { name: 'Sign out' }).click();
  }
}

=============== FILE: pages/cart/CartPage.ts ===============
import { BasePage } from '../BasePage';

export class CartPage extends BasePage {}

=============== FILE: pages/account/AccountPage.ts ===============
import { AuthedPage } from '../AuthedPage';

export class AccountPage extends AuthedPage {}

=============== FILE: pages/admin/AdminPage.ts ===============
import { AuthedPage } from '../AuthedPage';

export abstract class AdminPage extends AuthedPage {
  async openSection(name: string) {
    await this.page.getByTestId(`admin-nav-${name}`).click();
  }
}

=============== FILE: pages/admin/AdminUsersPage.ts ===============
import { AdminPage } from './AdminPage';

export class AdminUsersPage extends AdminPage {}

=============== FILE: pages/admin/AdminBillingPage.ts ===============
import { AdminPage } from './AdminPage';

export class AdminBillingPage extends AdminPage {}
