# Design

## Context

See `proposal.md` for the why. The device already syncs `regions`, every active `region_members` row of the person's
regions, and those members' `users` rows (`deployment/powersync/sync-config.yaml`: `essentials`, `region_activity`,
`members`). The PWA lists a person's regions as a section of its settings
(`apps/web/src/routes/(app)/settings/+page.svelte`) and shows one on `regions/[regionId]/+page.svelte`. The PWA's
`/regions` page is the operators' "All regions" and is not this list.

## Goals / Non-Goals

**Goals:** the two read-only surfaces, built from Expo UI's form and list rows, working offline and in all four layouts
without a layout of their own.

**Non-Goals:** any write, any server read, a new reusable row, a profile page for another climber.

## Look

Both surfaces are grouped lists of the platform, as the native settings page already is: a "Regions" section in the
settings whose rows lead on with the role as their value, and a region page of two sections, "Region" (name, created,
owner as label and value) and "Members" (letter avatar, name, "Invited by" below, role at the end).

| Option                                                  | Effort | Deviation | For                                                      | Against                                                     |
| ------------------------------------------------------- | ------ | --------- | -------------------------------------------------------- | ----------------------------------------------------------- |
| A. Section in the settings, Expo UI rows                | small  | none      | Where the PWA has it; both guidelines put accounts there | Two taps from the Profile tab                               |
| B. A "Regions" card on the Profile page, app's own rows | medium | some      | One tap                                                  | The profile is the logbook; a second row style for settings |
| C. A fourth tab                                         | large  | large     | Always visible                                           | Android: settings are no top-level destination; used rarely |

Chosen: **A**, the option within the guidelines and Expo UI, taken while the owner is away. The entry point stays a
question for the first look.

### Guidelines

| Page                                                                                                        | What it says on this                                                                                                                      | Design                                                                                 |
| ----------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------- |
| [Apple: Settings](https://developer.apple.com/design/human-interface-guidelines/settings)                   | General, rarely changed options and those "related to people's accounts" go in the app's settings area                                    | Follows                                                                                |
| [Apple: Lists and tables](https://developer.apple.com/design/human-interface-guidelines/lists-and-tables)   | Grouped style for groups of data; a disclosure indicator for rows that lead on; short row texts                                           | Follows: arrow only on rows that open a page                                           |
| [Android: Settings](https://developer.android.com/design/ui/mobile/guides/patterns/settings)                | Settings are not top-level; group them with headings; label of a row equals the title of its page; "Avoid account management" in settings | Follows, except that the regions sit in the settings as in the PWA: named to the owner |
| [Material 3: Lists](https://m3.material.io/components/lists/guidelines)                                     | Leading avatar for a person, supporting text one to three lines, trailing text for meta-information                                       | Follows: avatar, "Invited by", role as trailing text                                   |
| [NN/g: navigation found on mobile](https://www.nngroup.com/articles/find-navigation-mobile-even-hamburger/) | Hidden navigation is used less than visible; web study                                                                                    | Differs knowingly: two taps deep, for a page used rarely                               |
| [NN/g: utility navigation](https://www.nngroup.com/articles/utility-navigation/)                            | People look for "My Account" among the tools, and hiding them behind a gear can backfire; web                                             | Follows the place, the gear is the app's existing entry                                |

Other apps, from their help pages only, none used on a device: Strava lists a club's members on the club's overview
and gives admins a menu per member
([help](https://support.strava.com/en-us/articles/15401837-clubs-on-the-mobile-app)); Slack opens a person's profile on
a tap on their name ([help](https://slack.com/help/articles/360003534892-Browse-people-and-user-groups-in-Slack)). No
page found describes what a member row shows, its order or a count: the evidence on the row is the two guidelines
above. WhatsApp's group info would be worth opening on a device.

No dark pattern applies: nothing is preselected, hidden or counted.

### Differences from the PWA

| Point                                                                  | Native                               | State                                                   |
| ---------------------------------------------------------------------- | ------------------------------------ | ------------------------------------------------------- |
| Rows for forecast, statistics, map layers, tags, moderation, delete    | left out                             | on purpose (scope)                                      |
| "New region" and "Invitations" in the settings                         | left out                             | on purpose (scope), question                            |
| Region name row opens the name form for admins                         | read-only for everyone               | open: the name issue                                    |
| A member row opens a sheet with "View profile" and the admin's choices | rows do nothing                      | open: members issue; no page for another climber exists |
| Seat counter beside "Members"                                          | left out: it counts open invitations | open: members issue                                     |
| "Invite someone" section with the open invitations                     | left out                             | open: members issue                                     |
| Android: the role stands below the region's name, no arrow             | as Material's settings rows          | on purpose (platform), question                         |

## Decisions

- **Reads are watched queries on synced tables**, no server read and no mutator. `useRegions()` reads the person's
  memberships with `(select name from regions ...)` as a nested select, not a left join, which scans on synced tables,
  and sorts them by name with `sortByName` (`@grnyte/shared/i18n/collator`), as the PWA's `userRegionList` does.
  `useRegion(id)` reads the region with its owner's name, and the members with their own and their inviter's name,
  sorted by name as the PWA's `regionMemberList` does.
- **Three streams decide what is known.** "Not found" is said through `useRead` once `essentials` has synced, which
  holds the region and the person's own membership. The other members come with `region_activity` and their names with
  `members`: until both have synced once (`useSynced`), the members section shows no rows but why, from `rowsState`
  (`sync/read/missing.ts`) with `shown: 0` and `isOffline`: grey bars in place of three member rows while they can arrive (Expo UI `redacted` with a pulse on iOS, still Compose boxes on Android, whose row draws no React Native view in its title or second line), and `readNotice`'s
  texts for "not downloaded" and "failed", drawn as the app's `ContentNotice` in the section's place, below the region's rows (`SheetForm`'s `below`), with its button to try again: a row in a group that only reports a fault looked like a member. `useSynced` stays true after a
  device's first sync, so a region joined later lists whoever has arrived for the moment until the rest follows: the
  PWA's check has the same gap, and it is accepted.
- **A new folder `src/regions/`** with `useRegions.ts`, `useRegion.ts`, `role.ts` and `RegionForm.tsx` (the page's
  rows, with stories). `role.ts` is `feed/change/role.ts` moved, with its importers changed: its `roleLabel` already
  knows the owner and answers nothing for an unknown role. The settings section is part of `SettingsForm`, which gets
  the regions as a prop and already has stories.
- **The page is a `SheetForm`**, as the settings page. On iOS its list is lazy. On Android it is a `ScrollView` around
  a `Column` and builds every row at once. That is accepted: a region starts with 10 seats
  (`DEFAULT_MAX_MEMBERS`), raised by hand per region. A story with 40 members measures it.
- **Rows reuse what is there.** A region row is a `ListItem` with `leading(value, onPress)` from
  `map/explore/filter/rows/`, the existing pair for "a row that leads to a page" (iOS: value and arrow, Android: value
  below, no arrow). A read-only row is a `ListItem` with its value as trailing text and no arrow: this plan's choice,
  since an arrow is what says that a row leads on. A member row is a `ListItem` whose leading slot holds
  `profile/Avatar`, which `forms/conflict/ConflictAuthor.tsx` already hosts in Expo UI on iOS with `RNHostView`.
  `profile/UserRow` is a React Native row for a plain list and has no second line, so it does not fit inside a form
  section.
- **The route is `(tabs)/profile/regions/[id]`**, pushed from the settings. `+native-intent.ts` maps `/regions/<id>`
  to it for links in the app's own scheme, with its case in `start/routes.test.ts`, and `start/links.test.ts` holds
  the stack such a start builds. No link file claims `/regions` (`auth/app-links`), and that stays.
- **Names.** A region without its row shows a grey bar in place of its name; the PWA shows a loading text. A person is named by `personName`
  (`feed/data/person.ts`): "Deleted user" only without an id, "Someone" only once `members` has synced. The owner's
  row shows the name as soon as the device holds it, and until then a grey bar while the members load, or the short text of their state:
  not downloaded or failed. The inviter is the plain username and not `personName`: one who cannot be named
  gets no line, as in the PWA.
- **Not found** uses `missingNotice` with a new kind `region` and the existing `regions_notFound`.
  Tried on both systems: it draws in the row's leading slot as it is on iOS, where Expo UI hosts the slot itself,
  and inside an `RNHostView` on Android (`regions/rows.android.tsx`). No fallback was needed.

## State changes a person can see

| Change                                        | How it moves                                                              |
| --------------------------------------------- | ------------------------------------------------------------------------- |
| Region page opens and closes                  | the stack's push, the system's own, which follows reduced motion          |
| Rows arrive after the first read              | none: the read answers within a frame from the device                     |
| Members arrive on a device's first sync       | none: the grey bars are replaced by the rows, once in a device's lifetime |
| A role, a name or the owner changes by a sync | none: a rare change from elsewhere, the text is swapped in place          |
| A member or a region comes or goes by a sync  | the system list's own insert and removal, nothing added                   |
| Press on a region row                         | the platform row's own highlight or ripple                                |

The one motion of the app's own is the pulse of the grey bars on iOS (opacity 1 to 0.6 and back, a second each way),
which stands still with reduced motion. On Android the bars stand still (#2084).

## Subtract and tests first

- Nothing in the touched modules can go first: `feed/change/role.ts` is moved, not copied, and every other piece is new.
- Tests are written before the code they check, one at a time, and each is seen red. They stand at four seams, all
  plain modules: `regions/regions.ts` (the device's rows to the sorted list), `regions/region.ts` (the rows and the
  streams' state to what the page shows), `pages/missingNotice.ts` and `redirectSystemPath`. The expected values are
  literals from the spec's scenarios. The rows themselves are checked in Storybook and on devices, as the app has no
  component runner.

## Risks / Trade-offs

- [A React Native avatar in an Expo UI row may not size or may swallow the row's name for screen readers] → try it
  first on both systems; if it fails, the letter disc is drawn with Expo UI parts, and if that fails too the avatar is
  left out and named in the first look.
- [A region with many members builds all rows at once on Android] → accepted for the seat numbers there are; the
  40-member story is timed on the phone, and a slow one becomes a finding for a FlashList, not a fix here. Measured on the phone in the debug build: two frames of about 0.85 s when the story opens, the rest under 30 ms. A Release build was not measured; #2032 does that before it adds controls to the rows.
- [Expo UI's row is a button on iOS even without a press, so VoiceOver may call a read-only row a button] → checked
  with VoiceOver; if it does, the row gets the modifier that takes the trait away.
- [The Android settings guideline speaks against account management in settings] → the owner hears it with the first
  look.

## Open Questions

For the owner, with the first look. None changes the task list:

1. Are the settings the right place for the regions, or should the Profile page lead there directly?
2. Should the settings also show "Invitations" (accept) and "New region"? Both are outside the decided scope.
3. Letter avatars in the member list, as the PWA, or none, as in the first ascensionists field?
