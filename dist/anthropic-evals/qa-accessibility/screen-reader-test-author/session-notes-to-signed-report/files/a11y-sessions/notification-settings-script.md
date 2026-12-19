# Screen-reader script: Notification settings

URL: https://staging.app.example/settings/notifications
Pre-conditions: logged in as a user with email digests on, page freshly loaded,
virtual cursor at the top of the page.

Visible labels on the page, top to bottom: heading "Notification settings",
text field "Email address", checkbox "Product updates" (unticked), checkbox
"Security alerts" (ticked), select "Digest frequency" (Weekly), button
"Save preferences".

## NVDA + Firefox (Windows)

| # | Intent | Keys | Expected announcement | Why |
|---|--------|------|-----------------------|-----|
| 1 | Reach the page heading | H | "Notification settings, heading level 1" | 1.3.1 / 2.4.6 |
| 2 | Reach the email field | F | "Email address, edit" + current value | 4.1.2 / 3.3.2 |
| 3 | Reach Product updates | Tab | "Product updates, check box, not checked" | 4.1.2 |
| 4 | Reach Security alerts | Tab | "Security alerts, check box, checked" | 4.1.2 |
| 5 | Reach Digest frequency | Tab | "Digest frequency, combo box, Weekly, collapsed" | 4.1.2 |
| 6 | Save | Tab, Enter | "Save preferences, button", then "Preferences saved" | 4.1.2 / 4.1.3 |

## VoiceOver + Safari (macOS)

| # | Intent | Keys | Expected announcement | Why |
|---|--------|------|-----------------------|-----|
| 1 | Reach the page heading | VO+Cmd+H | "Notification settings, heading level 1" | 1.3.1 / 2.4.6 |
| 2 | Reach the email field | VO+Cmd+J | "Email address, edit" + current value | 4.1.2 / 3.3.2 |
| 3 | Reach Product updates | VO+Cmd+J | "Product updates, checkbox, unchecked" | 4.1.2 |
| 4 | Reach Security alerts | VO+Cmd+J | "Security alerts, checkbox, checked" | 4.1.2 |
| 5 | Reach Digest frequency | VO+Cmd+J | "Digest frequency, pop-up button, Weekly" | 4.1.2 |
| 6 | Save | VO+Cmd+J, VO+Space | "Save preferences, button", then "Preferences saved" | 4.1.2 / 4.1.3 |
