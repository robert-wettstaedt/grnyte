# Shared permission rules

## Why

The app's action row and more menu show each entry by role, by the same rules as the PWA and its server. Those
rules live in the PWA today. A copy in the app would drift, and an entry shown to the wrong role ends in a refusal.

## What changes

- `@grnyte/shared/entities/membership/region/permissions` holds the region permission names,
  `checkRegionPermission`, `canDeleteCreatedRow`, `canEditRegion` and `canReadRegion`.
- `@grnyte/shared/entities/<domain>/<name>/permissions` holds the rules of areas, blocks, routes, topos, files,
  ascents, moderation and reports (`canReport`).
- The rules take a membership as `RegionAccess`: the region and its permissions. The PWA's `UserRegion` fits it,
  and so does a synced membership joined with its role's permissions on the phone.
- The PWA's screens and its server import the rules from the library. Who may do what does not change.

The plan is `add-native-app`, design decisions 27 and 37, reviewed there. This change adds no requirement of its
own, so it carries no spec.

## Out of scope

The app's `ActionRow` and `MoreMenu`, with the test per role and screen, are the rest of #1325. The app role
(`app.admin`) stays in the PWA: it adds nothing on these screens.
