# Window size and app config for the native app

## Why

The app is locked to portrait and to iPhones, installs on Android versions it does not support, and each
adaptive layout would have to write out its own breakpoints. Decision 17 of `add-native-app` settles all of
that; this is its slice for #1266.

Two open issues change the same generated native projects and need the same rebuild, so they come along:

- #1421: a live change of display density or text size restarts the whole React app on Android.
- #1405: device and iCloud backups on iOS include the sync database.

## What changes

- One hook for the window's size classes, on Android's breakpoints. The Android bar reads it.
- The app config: every orientation, iPad, iOS 26 and Android 13 as minimum, predictive back off.
- Android keeps the activity alive when display density or text size changes.
- On iOS the folder of the sync database is excluded from backups.

## Non-goals

- The readable maximum width of pages (#1268), the side panel (#1272) and form presentation (#1269).
- The tab bar's look on iPad (#1267): checked here, changed there.
- The stored session. Its key is bound to the device, so a restored copy cannot be read.

No URL, remote function or synced table changes, so open web tabs are not affected.
