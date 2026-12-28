# Design

Native paths are under `apps/native/src/`.

## Context

The fields, the pages for a long text, the tags and the first ascensionists, the conflict choice and the queued save exist
(#1647, #1649, #1650, #1651). `forms/edit/` is the form for a name and a description that areas and blocks share; #1727 adds a
location to it and takes `useEditable` (the row, and whether there is a form) and `EditNotice` (what stands there instead)
out of it. The route's form has five more fields and two more pages, so it writes its own page from `forms/`, as the design of
the block's form foresaw.

`was` is what an edit sends beside its values: for each changed field the value that the form opened with. The server writes a
scalar only while it still holds that value, and applies a list as the difference between `was` and the new list.

## Goals / Non-Goals

**Goals:** one page from finished parts, with no second copy of the save, the comparison or the conflict rules.

**Non-Goals:** a form for adding a route. The fields' module takes plain values, so that form can use it later.

## Guidelines

Pages opened on 2026-12-28. Those on modality, sheets and dialogs are in the plans of the ascent's and the area's form.

| Page                                                                                                      | What it says                                                  | Here                                                        |
| --------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------- | ----------------------------------------------------------- |
| [HIG, Entering data](https://developer.apple.com/design/human-interface-guidelines/entering-data)         | Offer choices instead of typing where possible                | As it says, except for the year: **deviation**, see below   |
| [HIG, Text fields](https://developer.apple.com/design/human-interface-guidelines/text-fields)             | The right keyboard, a number formatter for numbers            | As it says: number keyboard, checked when the field is left |
| [HIG, Rating indicators](https://developer.apple.com/design/human-interface-guidelines/rating-indicators) | Not supported in iOS                                          | The app's `RatingField`, decided earlier                    |
| [Material 3, Text fields](https://m3.material.io/components/text-fields/guidelines)                       | "Optional" as supporting text; at most three connected fields | As it says                                                  |

**The year is typed.** About 127 years make a long menu, and four digits are faster. Effort small, deviation some. The maintainer
chose it on 2026-12-28 over `MenuField`, which the guidelines prefer, together with the order and grouping below.

## Decisions

### `route/form/`

| Module                                                                       | What it does                                                                         |
| ---------------------------------------------------------------------------- | ------------------------------------------------------------------------------------ |
| `RouteSteps.tsx`                                                             | Reads the route, gives `useEditForm` its save, and holds the nested stack            |
| `RouteContext.ts` with `useRouteForm()`                                      | Hands them to the pages                                                              |
| `RouteScreen.tsx`                                                            | The first page, or why there is no form                                              |
| `RouteFields.tsx` with its story                                             | Draws the fields from plain values                                                   |
| `RatingGuide.tsx`, `RatingGuide.android.tsx`                                 | The row "How to rate"                                                                |
| `RatingGuideSheet.tsx`                                                       | The sheet it opens                                                                   |
| `steps/RouteDescription.tsx`, `RouteTags.tsx`, `RouteFirstAscensionists.tsx` | The pages of the form                                                                |
| `device/editedRoute.ts`, `saveRoute.ts`                                      | The read and the save                                                                |
| `device/people.ts`                                                           | The region's first ascensionists with their usernames, for their page                |
| `device/values.ts`                                                           | The form's values, and `texts`, which turns them into what `updateRouteSchema` takes |
| `forms/edit/useEditForm.ts`                                                  | The changes, the conflicts and the save, taken out of `EditSteps`, which uses it too |

The routes `app/(modals)/routes/[id]/edit/{_layout,index,description,tags,first-ascensionists}.tsx` only export them.

### Fields and order

1. Name and description, joined. Hints `routes_form_nameHint`, `routes_form_descriptionHint`.
2. Grade (`routes_form_gradeHint`) and rating, joined, and "How to rate".
3. Tags. Left out when neither the region nor the route as it opened has one.
4. First ascensionists and the year (`routes_form_faYearHint`), joined.

A field with a conflict stands in a group of its own with its `ConflictField`, as in `EditFields`.

### Values

The form holds plain values, with null for nothing: `description`, `name`, `gradeFk`, `rating`, `firstAscentYear`, `tags`,
`firstAscensionists` (`name`, `userFk`). Never `undefined`: JSON drops it, and `was` would not name the field. The fields take
and give `undefined`, so `RouteFields` converts both ways.

A stored rating of 0 means none. The form keeps the 0 and shows no star: `was` must name the 0, or the server would refuse
every new rating. `texts` leaves it in `was`. (The web names it as empty.) The save sends only the fields that `was` names, so a stored rating or
year that the schema does not take stays as it is while another field changes.

### Reading

- `editedRoute.ts` reads the route with both lists and its region's `settings` in one statement, so that they come from one state
  of the device. For the lists it uses `ROUTE_TAGS` and `ROUTE_FIRST_ASCENTS` of `packages/shared/src/powersync/cardTree.ts`.
  `ROUTES_BY_ID_SQL` is built from the same two but finds a route by its number only, and a form opens by the uuid too.
- `routes` and the lists' tables come with the stream `guidebook` in one priority, which PowerSync applies in one transaction: a
  route is never there without its lists. `regions` comes with `essentials`, earlier.
- The region's tags stand in the row (`storedSetting`, `readTags`), so the first page knows from the start whether it has a tags field.
- `awaitsServer` on the route covers the lists too: `writeEdit` marks the route `pending` for an edit of a list alone.
- `useEditable` of #1727 names the stream `map`. It gets an optional parameter for the stream, so the other forms stay as they are.
- For the conflicts the route is watched, with the same statement; its lists go unused, as a list never conflicts.
- `people.ts` reads `first_ascensionists` of the route's region alone, with the username from `users` (stream `members`). The page's
  `answer` is "arriving" until `guidebook` has synced: only then is a name known to be new.

### Writing

`saveRoute` queues `routes.update` with `blockId`, `id`, the values that `was` names and `was`, both through `texts`: the schema wants texts in the
lists of `was` too. `was` is `routeEditWas(seed, values)` with what `useConflicts` asks for on top; never `wasOf`, which compares
lists in their order. With an empty `was` it writes nothing and answers as saved. A route that has left the device is refused with
`routes_notFound` before anything is queued. A name that another route of the block has is refused by the server for the field `name`.

`was.ts` exports `sameTags` and `sameFirstAscensionists`, the comparisons it already makes: the list pages ask with them
whether something would be lost.

### The list pages

Each holds its own value until "Done", asks before it is dropped (`useLeaveGuard`), and has the bar of `TextStep`: X and
checkmark on iOS, back arrow and "Done" on Android. That bar becomes `StepBar` in `forms/fields/page/`, which `TextStep` uses too.

- Tags: title `routes_form_tagsLabel`, line `routes_form_tagsHint`. The region's tags from `regions.settings` with `storedSetting` and `readTags`.
- First ascensionists: title `routes_form_faLabel`, line `routes_form_faHint`, left out during a search so that the results start
  at the top. The people come from `first_ascensionists` with the username from `users`.

### "How to rate"

The label is `routes_form_ratingGuideTitle` ("How to rate: stay objective"). It is the last row of the rating's card, below the
rating's `ConflictField` if there is one, and opens the app's `Sheet` with `routes_form_ratingGuideIntro` and the five points. The
row has no arrow, which stands for another page. The maintainer chose it on 2026-12-28 over a fold-out, as in the feed's "Show
changes": on Android the arrow of Expo UI's `Collapsible` does not turn. The sheet stands beside the form, as iOS's form holds only
SwiftUI.

### The year's field

`PlainNumber` keeps the typed text itself, so a version picked in a conflict would not show. It takes `version`, as `TextField`
does, and writes the value again when that changes.

The field takes any four digits, and `saveRoute` refuses a changed year outside 1900 to the current one at the field. A number field
holds what is typed within its range, so a "98" would have been saved as 1900 by a press on "Save" that leaves the field. On iOS a number field's error stands beside its label:
the year is the form's last field, and the keyboard covers what is below its text.

### A refusal out of view

This form is longer than the area's and the block's, so what is refused can be scrolled away. A conflict is told in a toast too,
beside the choice at the field. `useCheck` forgets the focus once a press on the action has closed the keyboard: iOS does not report that a row scrolled away lost it, and
the form then showed no dialog and hung.

### Notes for later builds

`routes.update` gets the note that native builds call it. The comments on `routes`, `regions`, `first_ascensionists`,
`routes_to_first_ascensionists` and `routes_to_tags` in `schema.ts` name the columns that they read.

## State changes the reader sees

| Change                                    | How it moves                                                                                                                                |
| ----------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------- |
| The form comes and goes                   | The system's own modal                                                                                                                      |
| "Loading…", then the fields               | No motion: a read from the device takes milliseconds                                                                                        |
| Grade up and down, stars filled           | The fields' own motion                                                                                                                      |
| The line below the stars changes          | No motion, and the row keeps its height: decided with the field                                                                             |
| The sheet "How to rate" comes and goes    | The system's sheet                                                                                                                          |
| A list or description page comes and goes | The system's push within the modal                                                                                                          |
| A tag or person is checked                | The list's own checkmark                                                                                                                    |
| The form's row shows what was confirmed   | No motion: it is there when the page slides away                                                                                            |
| A year out of range is refused            | No motion: the hint below the field becomes the error, as in every field                                                                    |
| A conflict arrives, a version is chosen   | A toast says so. The groups come apart and the choice fades in, as in the area's form. The grade rolls, the stars fill, the year fades over |
| Save turns into the busy sign, the toast  | As in every form                                                                                                                            |

With reduced motion each follows the system or the component it comes from. The page adds no motion of its own.

## Layouts

`FormBody` limits the width and keeps clear of the system's edges. Two columns would split a form of seven short fields and
break the order that the keyboard's "next" follows, so tablet and landscape keep one column.

## Differences to the web, on purpose

- The description follows the name, as in the block's form. The web has it after the tags.
- First ascensionists before the year. The web has the year first.
- The year is typed. The web has a menu.
- No path of areas above the fields, and no line that everything is optional: each field says so.
- Description, tags and first ascensionists have pages of their own. The description is plain text (#1544).
- A save closes the form onto the page it came from, and one without a change writes nothing.

## Options checked

`Collapsible` (dropped, see above), `Picker` and `Menu` of `@expo/ui`, the app's `Sheet`, Expo Router's modal group and nested stack. Nothing is drawn by hand and no
package is added.

## Risks / Trade-offs

- [#1727 is not merged yet] → groups 1 and 2 need nothing of it. Group 3 starts once it is merged, or on top of its branch if it is
  finished but still open. The pull request opens only after a rebase onto `develop` with #1727 in it.
- [The region's last tag is taken off a route] → the tags field stays: it goes by the tags the route opened with.
- [Two fast taps on a list page] → the pages hand on the state's setter, as the fields ask for.

## Tests

The read, the save and the people run in Node against `deviceDatabase()`; the link test covers the addresses. Stories show
the fields filled, empty, with conflicts and without tags. The page, its bar and the way to it are checked in the app.

Seams, each test written first and seen red: `readEditedRoute` and `saveRoute` over the device database, `readPeople`'s query, the two
comparisons of `was.ts`, and the address through the router.

## What goes

`TextStep` loses its bar to `StepBar`, `routeEditWas` its inline comparisons to the two that are exported, and `GAPS` its `edit`.
