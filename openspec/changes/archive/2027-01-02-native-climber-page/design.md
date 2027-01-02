# Design

## Options checked before building

- **The page:** Expo Router's `Stack` of each tab, as for `routes/[id]`. No new navigator.
- **The content:** `LogbookList`, `ProfileHeader`, `useProjectSections`, `ProjectListPage`, `useAscentRow`: all exist.
  `useAscentRow` decides edit and delete by the reader.
- **The states:** `missingNotice` (`pages/missingNotice.ts`) answers `failed`, `notDownloaded` and `notFound` for a page
  and gets a `user` entry. `missing` (`sync/read/missing.ts`), `useSynced` and `useRead` decide the state, as in
  `regions/useRegion.ts`. The header's placeholders are `ArrivingText`. Nothing new is drawn.
- **The data:** the synced `users` row of a member of a shared region holds `auth_user_fk` (never null), the key all
  profile reads take already. So the reads need no second SQL: they take another account. The row comes with the
  stream `members`.
- **Contributions:** `users/contribution-count` takes any `userId` already. It is the one number from the server.

## Decisions

1. **One key for all reads: the account.** `usePerson(id)` reads `username` and `auth_user_fk` of `users.nid = id`,
   waiting for the stream `members`. The reads take `account?: string` and fall back to the signed-in one. A deleted
   person has no row.
2. **One gate for all three routes.** `PersonGate` takes the id, the bar's `title` and what stands while the person
   is read (`waiting`). It sets the title in every state, shows `waiting` or the notice (drawn by `ListNotice`, clear of
   the bars), and renders its child only with the person. So no read ever runs with a missing account and falls back
   to the reader. The page waits with what the tab draws while it loads: `LogbookList` at
   `state="loading"`, without days, and the header with every value arriving. A "Show all" page waits with
   `RouteListPage` in its loading state, a screenful of placeholder rows under the title, as its specs ask
   (`logbook/profile-route-list-page`). Nothing new is drawn for waiting.
3. **One body for both profiles.** `person/ProfileBody.tsx` takes over what `app/(tabs)/profile/index.tsx` composes
   (header, project sections, days), with the account, the name, and what only the tab has as props (the invitation to
   explore, the debug button, where "Show all" leads: `/profile/list/...` on the tab, `/users/<id>/list/...` on the
   page). The tab keeps its title and settings button. Everything new lives in
   `apps/native/src/person/`: `profile/` holds 7 modules already, and the src root has no limit.
4. **The rows of a project show the profile's climber.** `useOwnTypes(account?)`, handed through `useProjectSections`
   and `ProjectListPage`, as the web's `statusByRoute` and the spec `logbook/profile-projects` say. The rule in
   `guidebook.md` gets the exception: on a profile, the types are the profile's.
5. **Addresses:** `/users/<id>`, `/users/<id>/list/open-projects`, `/users/<id>/list/completed-projects`, each under the
   three tabs, opened with `openPage`. A link goes through `+native-intent.ts` and `onTab`.
6. **Oneself:** the same pushed page. The ascent rows keep edit and delete there. Settings stay on the tab.
7. **Not there:** one notice for "unknown" and "in no shared region": the device cannot tell them apart.
8. **Failed logbook:** `noticeOf` titles it "Recent sessions didn't load" with "Retry", for both pages, as the pattern
   for profile lists says (issue comment of #2103). The project sections' failure is #2105.
9. **Empty lists of another person:** the days say "No climbs logged yet" without a button. The "Show all" pages get
   texts that do not say "you".
10. **The gap** `user-page` is removed. #2096 links its row directly.

## Look

The own profile's look, unchanged: title "Profile" in the bar with the system's back button, the header with avatar,
name and three numbers, then the sections. Effort small, deviation none.

| Option     | What                                               | Effort | Deviation                                      |
| ---------- | -------------------------------------------------- | ------ | ---------------------------------------------- |
| A (chosen) | Title "Profile", name in the header, as on the tab | small  | none                                           |
| B          | The name as the bar's title, header without it     | medium | none, but two looks for one view               |
| C          | Oneself jumps to the Profile tab                   | small  | some: Apple says not to change tabs for people |

A: both guidelines allow a title that names the page, and the same parts show the same way in both places.

### Differences from the web, each a question to the owner

1. No activity calendar, grade pyramid, first ascents and favorites: the native profile has none yet (#1551, #1851, #1852).
2. A pushed page with the tab bar and the system's back, where the web has a page without bars and a round back button.
3. "User not found" gets a second line that says why.
4. The days get the tab's "Show more" until #1894 replaces it with "Show all" for both pages.
5. A region's member row does not lead to the person yet (#2106).

### Guidelines

| Page                                                                                           | Says                                                                            | Design                                                                             |
| ---------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------- |
| [Apple, Tab bars](https://developer.apple.com/design/human-interface-guidelines/tab-bars)      | Tabs keep each section's navigation state; explain why a section is empty       | follows: pushed in the tab that shows                                              |
| [Apple, Toolbars](https://developer.apple.com/design/human-interface-guidelines/toolbars)      | Title: a word or short phrase for the view; standard Back                       | follows                                                                            |
| [Apple, Loading](https://developer.apple.com/design/human-interface-guidelines/loading)        | Show something at once, placeholders while content loads                        | follows                                                                            |
| [Android, Principles of navigation](https://developer.android.com/guide/navigation/principles) | A destination is pushed on the stack                                            | follows                                                                            |
| [Material 3, App bars](https://m3.material.io/components/app-bars/guidelines)                  | The headline describes the page, the section or the product; a back arrow leads | follows                                                                            |
| [NN/g, Empty states](https://www.nngroup.com/articles/empty-state-interface-design/)           | Never a false "nothing here" while loading; say the status                      | follows: `missing` decides                                                         |
| [NN/g, Error messages](https://www.nngroup.com/articles/error-message-guidelines/)             | Say precisely what failed, near its source, with a remedy                       | follows for the sessions; the person's own read says the general text with "Retry" |
| [NN/g, Skeleton screens](https://www.nngroup.com/articles/skeleton-screens/)                   | A skeleton mirrors the page, for waits under 10 s                               | follows                                                                            |

Say nothing on another person's profile: Android's layout basics, Material's progress indicators.

## Visible state changes

| Change                                               | Motion                                                                                                                                                                           |
| ---------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| The page opens and closes                            | the system's push and pop                                                                                                                                                        |
| The waiting page becomes the page                    | none: the gate swaps the loading list for the body, whose name is there at once; the numbers arrive with `ArrivingText` and the days as on the tab. Checked in a recording (3.2) |
| A "Show all" page's placeholder rows become its rows | `RouteListPage`'s own, as on the tab                                                                                                                                             |
| Placeholders become the notice                       | none: the notice replaces the whole content, as on the route lists                                                                                                               |
| Days and sections arrive                             | `AscentList`'s own, as on the tab                                                                                                                                                |
| A number arrives late (contributions)                | `ArrivingText`                                                                                                                                                                   |

No new motion.

## Risks

- `profile/index.tsx`, `LogbookList` and `+native-intent.ts` are edited by #1851 and #1894 too. They merge first; this
  change rebases and takes their sections into `ProfileBody`.
- A region with many members: the person's row is read by its key, no scan.
