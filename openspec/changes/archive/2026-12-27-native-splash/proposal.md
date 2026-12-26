# Proposal

## Why

The native app starts on an empty screen. Then either the welcome page's logo appears from nothing, or a signed-in
person's app does. The start has no picture of its own, and the welcome page's landing has nothing to land from.

## What Changes

- The app gets a still splash screen on both platforms: the logo, 132 dp wide, in the middle of the page's own
  background, light and dark.
- The splash stays until the first page can be shown as a whole, so nothing empty shows between the two.
- The welcome page's logo lands from exactly where the splash shows it: in every window, at every text size, and also
  where the page's logo is smaller. Where there is little room above the logo, it passes its place by less.
- When a signed-in person whose profile is on the device opens the app, and not by a link to a page, a short takeover follows the splash: the light crosses the rock's faces once
  and the logo opens into the app. It takes at most half a second, and none of it shows with reduced motion.

### Non-goals

- An animated splash icon on Android. Both platforms show the same.
- Any other change to the welcome page's entrance, its rings or the touches on its rock.
- A picture of the app's first page as the splash, a loading indicator on it, or any text.
- The rings' jump when a tablet is turned (#1605).

## Capabilities

### New Capabilities

- `interface/native-app-start`: what the native app shows from its launch until its first page stands.

### Modified Capabilities

- `auth/native-welcome-page`: the landing starts at the splash's logo everywhere, no longer higher where room is short,
  so on a phone on its side it starts behind the buttons.

## Impact

- `apps/native`: the app config, one new image, the root layout, the welcome route and page, and a new folder in
  `src/start/`. No entity module, table, route, URL, remote function or `manifest.id` changes, and nothing in the web
  app.
- One new dependency, `expo-splash-screen`, which is Expo's own and has native code. So the app's fingerprint changes:
  builds from before do not get this change over the air, and keep working as they are.
- No user-facing text.
