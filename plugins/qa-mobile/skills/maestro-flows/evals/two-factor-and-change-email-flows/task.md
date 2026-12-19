# Add UI tests for two-factor sign-in and changing the account email

## Problem Description

Two account features have no mobile UI tests yet:

1. Two-factor sign-in. Staging has a dedicated 2FA account and accepts the fixed
   one-time code 246810 for it.
2. Changing the account email. The user opens Account, then Email, enters the new
   address, confirms with their current password, and gets a "verification
   pending" banner on the account screen.

QA's staging accounts (from the team vault entry "staging mobile accounts"):

- standard account: qa.mobile@shop.example, password `Winter-Harbour-2026`
- 2FA account: qa.2fa@shop.example, password `Sp1ral-Staircase-88`

The flows live in the repo next to the existing ones in `.maestro/` and run on
Bitrise for every release branch and on QA's laptops. Screen ids are listed in
`notes/screen-ids.md`.

## Output Specification

Write `.maestro/login-2fa.yaml` and `.maestro/change-email.yaml`. You may change
or add other files under `.maestro/`. Add `README-maestro.md` with how to run the
two flows locally.

## Input Files

Extract the following files before beginning.

=============== FILE: .maestro/login.yaml ===============
appId: com.shop.app
---
- launchApp:
    clearState: true
- tapOn:
    id: "login_email"
- inputText: "qa.mobile@shop.example"
- tapOn:
    id: "login_password"
- inputText: "Winter-Harbour-2026"
- tapOn:
    id: "login_submit"
- assertVisible:
    id: "home_root"

=============== FILE: .maestro/reorder.yaml ===============
appId: com.shop.app
---
- runFlow: login.yaml
- tapOn:
    id: "nav_account"
- tapOn:
    id: "account_orders"
- tapOn:
    id: "order_row_0"
- tapOn:
    id: "order_reorder"
- assertVisible:
    id: "cart_root"

=============== FILE: notes/screen-ids.md ===============
# Screen ids (resource-id)

Login: login_email, login_password, login_submit
Two-factor: otp_root, otp_input, otp_submit
Home: home_root
Account: nav_account (bottom nav), account_root, account_email_row,
         account_email_pending_banner
Change email: change_email_input, change_email_password, change_email_submit
