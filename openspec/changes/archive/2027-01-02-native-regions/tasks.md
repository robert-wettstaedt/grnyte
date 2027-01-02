# Tasks

The rest of issue 2003 is built elsewhere: managing members in #2032, the name form in #2033.

## 1. Reads

- [x] 1.1 Move `src/feed/change/role.ts` (and its test, if it has one) to `src/regions/role.ts` and change its
      importers; the feed's tests and the type check pass
- [x] 1.2 Add `src/regions/useRegions.ts`: the person's active memberships with the region's name by a nested select and
      the role, sorted by name with `sortByName`; a Node test over the device database harness covers the order and a
      region whose row is missing
  - Apply note: a region whose name is empty shows `common_unnamed`, as the PWA's `toDisplayName`.
- [x] 1.3 Add `src/regions/useRegion.ts`: the region with its owner's name and its active members with their own and
      their inviter's name, sorted by name, through `useRead` on `essentials`, with `personName` for the owner and the
      members, the inviter's plain username, and the members' state from `rowsState` over the `region_activity` and
      `members` streams; a Node test covers the order, a former member left out, a member and an owner without a user
      row before and after the sync, an inviter without one, members not arrived online and offline, a failed read, and
      a region that is not there
  - Apply note: the members get a `useRead` of their own whose `arrived` is both later streams, as `RouteMedia.tsx`
    does, so the list is read again when they arrive; `shown` is 0 only before that.
  - Apply note: the SQL and the state rules of 1.2 and 1.3 live in a plain module beside each hook (`regions.ts`,
    `region.ts`), which the Node tests load, as `feed/data/feed.ts` beside `useFeed.ts`.
  - Apply note: the owner's name shows once the device holds it (the reader's own row comes with `essentials`), else
    the members' state in short; both are test cases.

## 2. Settings section

- [x] 2.1 Give `SettingsForm` the regions and `onRegion`, and draw the "Regions" section with `leading(role, onPress)`
      rows; no section while there is no region; a story shows two regions and one that is still loading
- [x] 2.2 Read `useRegions()` in `app/(tabs)/profile/settings.tsx` and push `/profile/regions/<id>`; seen on the
      simulator

## 3. Region page

- [x] 3.1 Try a React Native `Avatar` in the leading slot of an Expo UI row on iOS and Android, starting from
      `ConflictAuthor.tsx` (Android's row needs its own `RNHostView`), and write the result into the design's risk;
      fall back as the design says
- [x] 3.2 Add `src/regions/RegionForm.tsx` with the "Region" and "Members" sections and stories for: three roles, a
      member invited by another, a long name at the largest text size, members still on their way, not downloaded, a failed read, and a
      region with 40 members
  - Apply note: inside the form the notice is a `ListItem` with the text and a second `ListItem` for "try again".
- [x] 3.3 Add the kind `region` to `pages/missingNotice.ts` with `regions_notFound`, and a new
      `pages/missingNotice.test.ts` with its case
- [x] 3.4 Add the route `app/(tabs)/profile/regions/[id].tsx`: title, `RegionForm`, the notice when it is missing;
      opened on the simulator for a region that is there and for an id that is not
- [x] 3.5 Map `/regions/<id>` in `app/+native-intent.ts` and add its case to `start/routes.test.ts` and to
      `start/links.test.ts`, each seen red once

## 4. Copy and notes

- [x] 4.1 i18n: confirm that every text uses an existing key in `en.json` and `de.json` (`settings_regions`,
      `regions_title`, `settings_regionName`, `regions_createdAt`, `roles_*`, `regions_members`, `regions_invitedBy`,
      `regions_notFound`, `common_syncing`, `common_unnamed`, `profile_deleted`, `profile_unknown`, and
      `readNotice`'s); add a key to both files only where
      one is missing
- [x] 4.2 Add a "Lists of members and where groups are reached" section to `.claude/skills/ux-research/findings.md`
      with the sources from the design
- [x] 4.3 Name `src/regions/` in the layout list of `apps/native/AGENTS.md`

## 5. First look

- [x] 5.1 Post the first screenshots of the settings section and the region page for iPhone and Android, with the list
      of differences from the PWA and the three questions from the design

## 6. Verification

- [x] 6.1 Over the touched paths: `npx prettier --write`, `npx eslint`, the native vitest files of this change, then
      through the check slot `npm run check -w @grnyte/native`, `npm run lint:unused`,
      `npm run lint:duplication` and `npm run lint:health`
- [x] 6.2 `/grnyte-verify-native`: iPhone, tablet, foldable (closed, half open, open), small phone and the Android
      phone; portrait and landscape, light and dark, English and German, the largest text size, the accessibility
      tree on both systems, errors and warnings
- [x] 6.3 `/review-loop +thermo +security` until a round is clean
- [x] 6.4 On the Android phone: the TalkBack pass, and the 40-member story timed, the time written into the design's
      risk

## Workflow follow-up

- Archive the change before the pull request is marked ready.
- After the merge, write into issue 2003 what #2032 and #2033 need to know, then clean up.

## Discovered

- [x] [later] #2038 "Invitations" and "New region" in the settings, as the PWA has them
- [x] [later] #2032 In the signed-in app: a role changed elsewhere shows on the open page after the sync, and a member
      without rights and an admin see the same rows. The page has no branch on rights and reads through watched
      queries; #2032 changes roles in the app and checks it there.
- [x] [later] #2032 Forty members in a Release build: the debug build drew two frames of about 0.85 s when the
      story opened.
- [x] [later] #2084 The placeholder bars stand still on Android: a Material row draws no React Native view in its title or second line.
