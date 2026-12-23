# Shared sibling navigation

## Why

The app's sibling bar steps through places and routes by the same rules as the PWA, and it may only show a
position once the sibling list may be summarised. Both rules live in the PWA today. A copy in the app would
drift.

## What changes

- `@grnyte/shared/navigation/siblings` holds `toSheetNav` and `SheetNav`. The keyboard helpers beside them use
  DOM types and stay in the PWA.
- `@grnyte/shared/sync/phase` holds `QueryPhase`, `summaryOf` and `expectingMore`. The resource that computes a
  phase uses runes and the syncing pill, so it stays in the PWA.
- The PWA's screens import both from the library. Nothing they show or do changes.

The plan is `add-native-app`, design decisions 26 and 37, reviewed there. This change adds no requirement of its
own, so it carries no spec.

## Out of scope

The app's `SiblingPill` for iOS and Android is the rest of #1324. The orders the PWA steps through
(`areaList`, `block/order`, `orderRoutesByTopo`) move with the screens that need them (decision 37).
