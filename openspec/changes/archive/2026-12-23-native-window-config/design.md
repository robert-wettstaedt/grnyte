# Design

The frame is decision 17 of `add-native-app`. This file holds what it left open.

## 1. Size classes

`shell/windowSize.ts` turns a window into `{ width: 'compact' | 'medium' | 'expanded', height: 'compact' |
'regular' }`; `shell/useWindowSize.ts` feeds it `useWindowDimensions`. Two files, because no Node test can load
React Native. `barShape` in `shell/tabs.ts` takes the classes instead of its own 600, 840 and 480.

## 2. App config

- `orientation: 'default'`, `ios.supportsTablet: true`, `ios.deploymentTarget: '26.0'`,
  `android.predictiveBackGestureEnabled: false`. The last is Expo's default today, written down because the map
  sheet depends on it.
- `minSdkVersion` 33 through `expo-build-properties`, the only one of these without a config key of its own.

## 3. Density and text size on Android

React Native takes both changes without a restart, but the activity has to declare them: `density` and `fontScale` join
`android:configChanges`. `app.config.ts` does it with a manifest mod that adds to Expo's list instead of replacing it.

Not everything follows a new density while the app is in front:

- The map reads the density when it is made, so it is keyed on the window's scale and made again. A map moved by hand
  returns to its first view then, as it did when the activity restarted.
- React Native skips the update of a text whose colour or content changed since it was mounted, and the text keeps
  its old size. The items of the Android bar are keyed on the scale for that reason. Page text can still be affected:
  accepted, because a key higher up would throw away the open pages.
- The native header's title keeps its size until the page is opened again.

Text follows a new text size at once, but `useWindowDimensions` reports the new `fontScale` only when the app is
resumed. Tab icons divide by it, so they are cut off until then.

## 4. Backups on iOS

`expo-file-system` cannot set the flag, and SQLite's files come and go, so the flag goes on the folder, which
covers what is in it. A local Expo module (`modules/backup`, iOS only) sets `isExcludedFromBackup`, and
`sync/native.ts` calls it on every open: an existing install is covered from its next start.

Rejected: the cache folder (iOS may empty it, and with it the queued writes) and patching the app delegate from
a config plugin (a string patch that breaks silently with the template).

A folder that cannot be marked stops the open: an account's rows never land in a backup unnoticed.

## The PWA at the same widths

| Width                    | PWA                                   | App                                                      |                                                 |
| ------------------------ | ------------------------------------- | -------------------------------------------------------- | ----------------------------------------------- |
| 600 to 767               | bottom bar, a place as a bottom sheet | a place as a side panel                                  | on purpose (decision 17: Android's breakpoints) |
| 768 to 839               | rail                                  | Android and iPhone: bottom bar; iPad: tab bar at the top | on purpose (decision 12)                        |
| from 840, lower than 480 | rail                                  | Android and iPhone: bottom bar                           | on purpose (decision 12)                        |
| from 840                 | rail                                  | Android: rail; iPad: the system's tab bar at the top     | on purpose (decision 12)                        |
| any                      | feed and profile keep to 768 px       | full width                                               | open, #1268                                     |
| any                      | rotates freely                        | rotates freely                                           | fixed here                                      |

## Titles on an iPad

A wide iPad window has the tab bar where a small title would be, so the title of a tab's first page was hidden. Feed
gets the large title that the plan already asks for on iOS (Explore is the map and has no title): it sits below the bar and scrolls away. Pushed
pages keep the small title, which the system moves below the bar.

## Test-first seams

- `windowSize.test.ts`: 599, 600, 839 and 840 wide, 479 and 480 high.
- `app.config.test.ts`: the config values, and the manifest mod over Expo's own list.
- The backup flag, live density and text size, rotation and iPad are seen on devices. No Node test shows them.

## Removed first

- The breakpoint numbers in `barShape`.
