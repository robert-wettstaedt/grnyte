# Proposal

## Why

On an iPhone in landscape the blurred bar behind the header ends at the safe area on both sides of the ascents list (#1940). iOS ends the blur where the scroll view ends, and `AscentList` keeps the scroll view inside a `SafeAreaView`.

## What Changes

- The list runs to both edges of the screen. Its content keeps clear of the safe area with padding, as `FeedList` does since #1918.
- This reaches every page with the list: the profile, a route's page with all ascents, and the page a link to one ascent opens. Each has a `SafeAreaProvider` of its own, so beside Android's rail the insets are still measured from the page.

The rows stand where they stood before. Nothing moves that did not move before.

## Look

Effort small, deviation none: the bar then looks as the system draws it on every other page.

## Non-goals

- The look of the rows and of the header.
- The other `SafeAreaView`s of the app: they stand inside their scroll view, or around content that does not scroll.

## Impact

`apps/native/src/ascents/list/AscentList.tsx`. No spec changes.
