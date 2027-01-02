# A page with all sessions of the native profile

## Why

The profile's "Recent sessions" grow in place: six days, then "Show more" adds six. Every other list of the profile ends in a row "Show all" that
opens a page. The owner decided that the sessions follow the same rule (#1894).

## What Changes

- The profile shows the six latest days and then a row "Show all 200", with the number of the person's ascents once the whole logbook is on the
  device, and "Show all" until then.
- A page of the app, `/profile/list/sessions`, titled "Sessions": all days, newest first, as a long list that draws only the rows in reach,
  below a line that counts the ascents.
- A row there opens, edits and deletes as on the profile, and "back" returns to the same place of the list.
- `MoreDays` goes, and with it the growing of the profile's list.
- One new text, `profile_sessions`, in English and German.

Nothing here changes a URL of the web app, a remote function, a mutator, a synced table or `manifest.id`. No open tab or installed build is affected.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `logbook/own-profile`: the list of the profile ends in "Show all" in place of "Show more", and gains the page behind it.
- `logbook/profile-projects`: neither where the sections stand nor their motion names "Show more" any more.

## Non-goals

In scope are the row, the page with its states (rows, loading, empty, not downloaded, failed) and all four layouts. Not in scope: search, sort and filter on the page; day titles that stay at the top (#1864); the page for lists of routes (#1863, used as it is); the route's
list of ascents, which stays a `FlatList`; other people's profiles.

## Impact

- Routes of the app: `apps/native/src/app/(tabs)/profile/list/sessions.tsx`, new; `profile/index.tsx`.
- Modules: `ascents/logbook/page/` (`MoreDays` goes, `all/` is new), `map/place/list/PlaceCell.tsx` and its two users, `route/section/SeeAllRow.tsx`.
- Reads: the logbook (`LOGBOOK_SQL`: `ascents` with their routes, blocks, areas, files, video streams and users), existing. Writes: the delete of an ascent, existing.
- Copy: `profile_sessions`. `profile_sortSessions` has the same word, but names an order: a title gets a key of its own.
- Built on the branch of #2092, which is not merged yet: rebased onto `develop` once it is.
