# Update readiness for the native app

## Why

A build can only ever receive an over-the-air update if `expo-updates` is in it. Added after v1, it would miss
everyone who stays on v1. This is decision 22 of `add-native-app` for #1305.

## What changes

- The app ships `expo-updates`, asks grnyte on every start and never waits for the answer.
- `/api/updates` tells every build that there is no update, in the Expo Updates protocol, with a signature.
- The certificate that checks updates is built into the app. The maintainer keeps its key.

## Non-goals

- Publishing an update, hosting bundles, or a second channel.
- Any screen or copy. The notices for outdated builds stay as they are.
- `X-App-Version` on the update check: a build below the required version may ask, and learns nothing.

The change adds one URL and changes none, so open web tabs are not affected.
