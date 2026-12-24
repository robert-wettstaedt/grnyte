# Proposal

## Why

The app follows the system's language and the system's notification permission, but the settings page does not say
so and offers no way there. A reader who wants the app in another language has to find the system's page alone.

## What Changes

- The settings page's "Language" section gets a row "App" that shows the app's language and opens the system's
  language page for the app, and one line below the section that says the system decides it.
- A row "Notifications" opens the system's notification page for the app.
- The notification card on the temporary Profile screen opens that page too, in place of the app's general page.

## Scope

In: the two rows, the line of text, and how they open the system's pages.

Out: the settings page itself and its selects (`native-settings`), a page for the six push switches, and every
other settings section.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `navigation/native-tabs`: settings lead to the system's pages for the app's language and notifications.

## Impact

- `apps/native`: a new native module, `expo-intent-launcher`, so this needs a new native build on Android. iOS uses
  React Native's own `Linking` and gets the Info.plist key `UIPrefersShowingLanguageSettings`, so it needs a new build too.
- `packages/shared`: an icon and two message keys.
- No route, table or synced shape changes. Nothing here is client-breaking.
