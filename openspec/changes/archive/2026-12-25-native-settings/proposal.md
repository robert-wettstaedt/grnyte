# Proposal

## Why

The native app has no settings. The language of emails and push notifications, the grade scale and the units can only
be chosen in the web app.

## What Changes

- A settings button in the Profile tab's top bar pushes a settings page inside the tab.
- The page holds three selects: the language of emails and notifications, the grade scale and the units.
- A choice shows at once and joins the device queue, so it also works offline.

## Scope

In: the settings button, the page, the three selects and their write.

Out, each with its own change or issue:

- The rows that open the system's language and notification pages for the app (`native-settings-links`).
- The app's language on every API call (`native-api-language`).
- The username, email, password, sign-in methods and account deletion pages, the regions, feedback, legal and admin
  sections, and sign-out, which stays on the temporary Profile screen.
- A page for the six push switches.
- A theme choice, a UI language choice and an install prompt: the system has them (`add-native-app`, decision 13).
- The PWA: its settings write stays as it is and does not join the queue.

## Capabilities

### New Capabilities

- `navigation/native-tabs`: how settings are reached and what they choose. The rest of the capability is still
  planned in `add-native-app`.

### Modified Capabilities

None.

## Impact

- `apps/native`: the Profile tab's routes, a new `src/settings/` and the queue list. No new native module, so no new
  native build.
- `packages/shared`: a queue entry for `users.updateSettings` and one message key.
- A native build now calls the `users.updateSettings` mutator; it is recorded there. No route, table or synced shape
  changes. Nothing here is client-breaking.
