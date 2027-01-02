# Design

## Context

See `proposal.md` for the why. The PWA's picker is `apps/web/src/lib/entities/guidebook/merge/picker/GuidebookPicker.svelte`,
a list of `PickerItem`s with a search. `MoveSheet.svelte` (through `MovePanel.svelte`) and `MergeSheet.svelte` (through
`MergePanel.svelte`) fill it, and so does `CreateOnMap.svelte` on the map, which is not in this change's scope.
`MovePanel.svelte` puts the path above it as crumbs, hides them while a search text is there, and keys the picker by
level.

The native app has the parts: `LinkRow` and `RowPicture` (`src/ui/kind/`) draw a place as a row with its icon tile,
`kindOf` names its kind, `NameSearch` (`src/ui/search/`) is the search field on both platforms, `PlaceList`
(`src/map/place/list/`) is the model for a FlashList in a rounded group, `SectionHeading` (`src/route/section/`) heads a
group, `ContentNotice` and `SearchNotice` (`src/ui/notice/`) stand for content that is not there, and `useStep` with
`Stepped` (`src/ui/motion/step/`) moves content that gives way to other content on the same page.

The component reads nothing: no synced stream, no server read, no mutator, no remote function. No schema change.

## Goals / Non-Goals

**Goals:**

- One component that move and merge can both fill with plain values, with the PWA's meaning of a row.
- Built from the system's and the app's existing parts, so that it looks and answers like the lists around it.

**Non-Goals:**

- Routes, data, the confirming button, and a tablet layout of its own (see `proposal.md`, Non-goals).
- What only `CreateOnMap.svelte` passes: `meta`, `restLabel` and `orderKey`. The issue that brings creating on the
  map to the native app adds them if it still needs them.

## Options checked before building by hand

| Need               | Checked                                                                                                                          | Taken                                                                          |
| ------------------ | -------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------ |
| The levels         | Expo Router's native stack (a page per level), an in-place list with a path                                                      | Look, below                                                                    |
| The search field   | Expo Router's `headerSearchBarOptions` (iOS), `@expo/ui` Compose parts in `PillField.android`                                    | `NameSearch`, which is both                                                    |
| The list           | `@expo/ui` `List` (not virtualized, and a Compose list does not scroll in Android's sheet), `FlatList` (lint refuses), FlashList | FlashList, as `apps/native/AGENTS.md` asks for a list that can get long        |
| The row            | `@expo/ui` list rows (no icon tile, no second line that wraps with a reason), `LinkRow`                                          | A row of its own on `PressableRow`, with `LinkRow`'s measures and `RowPicture` |
| The path           | Apple's path control (Mac only), Material 3 (no such component), `@expo/ui` (none)                                               | Custom: a React Native `ScrollView` of links. Nothing native fits              |
| The level's motion | The native stack's push (needs a page per level), `useStep` and `Stepped`                                                        | `useStep`, which gets a sideways direction                                     |
| Android's back     | Expo Router (a page per level), React Native's `BackHandler`                                                                     | `BackHandler`, as `useLeaveGuard` and `PlaceStack.android` use it              |
| Loading, empty     | `RowPlaceholders` (no card, no side margin, a 48 pt lead: it would not stand where the rows do), `ContentNotice`, `SearchNotice` | The row's own loading state, as `LinkRow` has one; both notices as they are    |

`LinkRow` itself does not fit: it always opens (arrow, `onPress` required) and has no state for a row that cannot be
used. Its measures are private today (`PICTURE`, `PICTURE_ROOM` and its `styles` in `LinkRow.tsx`). This change exports
them from `LinkRow.tsx` as `LINK_ROW`, and the picker's row uses them with `RowPicture`, so the two rows cannot drift
apart. They do not get a module of their own, because `src/ui/kind/` already holds seven.

## Look

The look in a sentence: a grouped list of places as everywhere in the app, a search above it, one line that says
where you are, and weak rows with a reason for what cannot be picked.

### Guidelines

| Page                                                                                                                                                                                      | What it says on this problem                                                                                                                                                                        | This design                                                                                                         |
| ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------- |
| [Apple: Lists and tables](https://developer.apple.com/design/human-interface-guidelines/lists-and-tables)                                                                                 | A hierarchy of lists helps people navigate, as Settings does. Rows that lead into a subview take a disclosure indicator. A list of options shows a brief highlight, then the choice.                | Follows for the rows: one that opens has the arrow, one that is picked has none. Differs: the levels are not pages. |
| [Apple: Searching](https://developer.apple.com/design/human-interface-guidelines/searching), [Search fields](https://developer.apple.com/design/human-interface-guidelines/search-fields) | Show the scope of a search in the placeholder. Search while typing. An inline field where it searches one view.                                                                                     | Follows: the caller's prompt names the scope ("Search areas and sectors"), every key reports.                       |
| [Apple: Path controls](https://developer.apple.com/design/human-interface-guidelines/path-controls)                                                                                       | A path control shows a place in a hierarchy. Not supported in iOS.                                                                                                                                  | Differs, chosen by the owner: a path line of our own on iPhone too.                                                 |
| [Apple: Sheets](https://developer.apple.com/design/human-interface-guidelines/sheets), [Modality](https://developer.apple.com/design/human-interface-guidelines/modality)                 | Say nothing on picking from a hierarchy.                                                                                                                                                            | Nothing to follow: the page around the picker is the later screens'.                                                |
| [Material 3: Lists](https://m3.material.io/components/lists/guidelines)                                                                                                                   | A single-action list item does one thing, such as navigating. Trailing icon for status. Keep visuals in the same place in each row. Gaps for contained lists.                                       | Follows: one action per row, icon tile first, arrow last, Android's rows parted by gaps (`groupRow`).               |
| [Material 3: Search](https://m3.material.io/components/search/guidelines)                                                                                                                 | A search bar at the top of the content it searches, with a hint that says what. Results in a list below it.                                                                                         | Follows: `PillField.android` above the rows.                                                                        |
| [NN/g: Mobile subnavigation](https://www.nngroup.com/articles/mobile-subnavigation/)                                                                                                      | A list that replaces itself level by level can disorient, and people press Android's back to go up and leave instead. A trail of crumbs in such a menu lowers that risk, if it looks like one. Web. | Follows its remedies: the path line says where one is, and Android's back goes up a level before it leaves.         |
| [NN/g: Breadcrumbs](https://www.nngroup.com/articles/breadcrumbs/)                                                                                                                        | On mobile, crumbs must not wrap, be small or crowded. The last crumb is the current place and no link. Separate with ">". Web.                                                                      | Follows: one line that scrolls, each link at least 44 pt high, the last crumb plain and strong, arrows between.     |

### Other apps

Two of five tries said something. Google Drive's help ([Android](https://support.google.com/drive/answer/2375091?hl=en&co=GENIE.Platform%3DAndroid),
[iPhone](https://support.google.com/drive/answer/2375091?hl=en&co=GENIE.Platform%3DiOS), read) says for a move: "Choose
the folder, then tap Move here". Apple's guide to Files
([read](https://support.apple.com/guide/iphone/organize-files-and-folders-iphab82e0798/ios)) names "Move" and that some
items cannot be moved, but not how the folders are gone through. The help pages of Notes and Todoist say nothing, and
theCrag's page did not open. That Android's file app shows the path as crumbs is the owner's observation, not read in a
source. No dark pattern is involved: nothing is preselected or hidden.

### Options

|           | A: levels as pages                                                                                | B: one page, path line                                                        | C: the PWA's as it is                                             |
| --------- | ------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------- | ----------------------------------------------------------------- |
| What      | Each level is a page of the system's stack. Its title names the level, back goes up. No path line | The list changes in place. One line above it holds the path, each part a link | Crumbs that wrap, kind as a colored chip                          |
| Effort    | medium                                                                                            | medium to large                                                               | medium                                                            |
| Deviation | none                                                                                              | some                                                                          | large (crumbs wrap, chips are not the app's way of naming a kind) |
| For       | System slide, swipe back and Android's back gesture come free                                     | Every ancestor visible and one tap away, the same as the PWA                  | Nothing on a phone                                                |
| Against   | The screens push a route per level, ancestors included, or back leaves the picker                 | Own control, own slide, back has to be caught                                 | NN/g: no wrapping crumbs on mobile                                |

**Chosen: B**, by the owner on 2027-01-01: a path line shows where one is, and Android's file app has one too. A was
the recommendation. The deviation from Apple's guidelines (a path control on iPhone) is known and chosen.

B also fits the main spec `guidebook/moves` as it stands: the picker opens at the entry's current place and the
path lets a person step up, and an opened search result shows where it lies.

### Differences from the PWA

|                                                           | PWA                                                           | Native                                                                         |                                                                   |
| --------------------------------------------------------- | ------------------------------------------------------------- | ------------------------------------------------------------------------------ | ----------------------------------------------------------------- |
| Path                                                      | Crumbs that wrap onto further lines                           | One line that scrolls sideways and shows its end                               | on purpose: NN/g, no wrapping crumbs on a phone                   |
| Android's back                                            | The browser's                                                 | Goes up one level, and leaves only from the first                              | on purpose: NN/g                                                  |
| Kind of a row                                             | Chip "Area" or "Sector" at the row's end, nothing for a block | Icon tile and the word in the second line, for every kind                      | on purpose: `kindOf`, as every native row                         |
| A row that cannot be picked                               | The whole row at half strength                                | Tile and name weak, the reason in the muted color at full strength             | on purpose: a reason at half strength is hard to read in sunlight |
| Loading                                                   | Nothing until the rows are whole                              | Rows in their loading state                                                    | on purpose: the app's rule for waiting                            |
| Empty level                                               | One muted line                                                | `ContentNotice` with the caller's words                                        | on purpose: the app's rule for missing content                    |
| Search without a match                                    | The caller's words, one muted line                            | `SearchNotice`: "No results for …", the same as every native search            | on purpose: one wording for a search without a match              |
| Search field                                              | Own field in the list                                         | The system's in the title bar on iOS, the app's pill above the list on Android | on purpose                                                        |
| Height                                                    | A box of fixed height, or `fill`                              | Always fills the page                                                          | on purpose: a page, not a box                                     |
| `meta`, `restLabel`, `orderKey`                           | There, used by creating on the map only                       | Left out                                                                       | on purpose: no user in scope                                      |
| `info`, `crumbs`, `reason`, `openable`, rows listed first | as is                                                         | the same                                                                       | same                                                              |
| `dimmed`: a weak row without a reason                     | Sectors, when an area is moved                                | Left out: a row that cannot be picked always says why                          | on purpose: nobody should have to guess                           |

## Decisions

### Where it lives and what it is made of

`apps/native/src/picker/`, a new folder at the root of `src`, since move and merge both use it and `src/ui/` is full.
All of these are new files:

- `item.ts`: `PickerItem`, the PWA's with `kind: KindName` in place of `badge`, `Crumb`, and `keyOf` for both.
- `placed.ts`: the order that keeps shown rows in place, a pure function over the keys placed so far. It is the PWA's
  bookkeeping: a row that leaves keeps its place for its return, and a new level or search text starts anew.
- `cells.ts`: the rows listed first, their heading and the other rows as the cells of one FlashList, each row with its
  place in its group (`first`, `last`), as `map/place/list/cells.ts` does. A row in both lists stands once, with the
  first group.
- `spoken.ts`: what a screen reader says for a row.
- `PickerRow.tsx`: one row.
- `search/follow.ts`: when the caller's search text is written into the field, a pure rule.
- `PlacePicker.tsx`: the search, the path line, the list, loading and empty.
- `path/`: `PathLine.tsx` and `useBackUp.ts`.

The rules and the row of the list stand in `rows/` (`placed`, `cells`, `spoken`, `PickerRow`), so that the folder stays
below eight modules. `PickerRow` is the first to use `RowPicture` from another folder, so that gets a story of its own.
The path line stands above the list and outside the step. On iOS the list goes under the title bar by itself and the
line does not, so the line takes the bar's height as its room above.

Alternative: `src/ui/kind/`, beside `LinkRow`. Refused: the folder has seven modules.

### Keys

A level mixes areas and blocks, whose ids come from two tables. The PWA's callers shift block ids by 2^40 for that.
A crumb is `{ id: null | number; kind: KindName | 'region'; label: string }`. `keyOf` builds on `markerKey`
(`map/markers/places/places.ts`), which already keys an area and a block this way, and answers the table and id (`area-5`, `block-5`, `route-5`; a sector is an area) of an item or of a crumb
of the path, and `region` for the path's first crumb, whose id is `null`. The list, the placed order, the cells, the
crumbs and the level use only that key, so an area and the block of the same number that is opened inside it are two
levels. Callers pass plain ids with their kind.

### The row

`PressableRow` with `RowPicture` (no photo, so the icon tile), the name, a second line and, for a row that opens, the
arrow. The second line is the reason if there is one, else the kind's word followed by the crumbs
("Sector · North › Moss Wall"). The measures are `LINK_ROW`.

A row with a reason and an `info` one are plain views, not `PressableRow`s: no press effect. The first
draws tile and name at 0.45 strength and carries `accessibilityState={{ disabled: true }}`; an `info` row is drawn at
full strength and has no role. A row without a `title` is loading and draws `LoadingText` in the same places, as
`LinkRow` does for a missing name.

Alternative: extend `LinkRow` with `disabled`, `reason` and an optional `onPress`. Refused: it would give every
caller of `LinkRow` three props only the picker uses.

### The list

One FlashList, `keyExtractor` by the cell's key, `getItemType` by row or heading. Rows are keyed by their item, since a
FlashList hands a row's component to another item. It starts from `PlaceList` but needs none of its kept scroll,
arrivals or build-up: a level opens at its top, and new rows only come below the shown ones. The ground is the page's
(`useGroupColors`), rows are parted as `groupRow` does.

While the rows are not whole and there are none, the list's data are three loading rows, the app's count for a list
of unknown length (`rowCount` of `src/loading/row/`). Once whole and empty, a scroll view in the list's place holds the notice, since a FlashList does not centre its
`ListEmptyComponent` in the room it has: without a search text
`ContentNotice` with the caller's `emptyLabel` in the room of the list (`useNoticeRoom`), with a search text
`SearchNotice`, which keeps to the top because the keyboard covers the middle. Both are read out (`announce`).

### The path line and the levels

`PathLine` draws the caller's `path`, the region first, as one line in a horizontal `ScrollView`: every crumb but the
last is a link that reports itself through `onJump`, the last is plain, strong text marked as the current place. Arrows
stand between them. Each link is at least 44 pt (48 dp on Android) high. When the path changes, the line scrolls to its
end, so the current level shows; with reduced motion it jumps there. React Native has no landmark, so the last
crumb's spoken label starts with `moves_where` ("Where you are"). It is not drawn while a search text is there, as in the PWA, and not at all without a `path`, which
is merge's case.

The picker keys its list and its placed order by the last crumb's key. The step between two levels moves by `useStep`
and `Stepped`, and its direction is taken in the press, before the content changes, as `useStep` asks: a row that
opens steps down, a crumb or Android's back steps up. The new level comes from the trailing side going down and from
the leading side going up, 30 pt with a fade, on the app's spring. `useStep` gets an optional axis for that, given once
(`travel.ts`, `stepMotion.ts`), vertical as today by default, and `Stepped`'s `id` also takes a string. With reduced
motion it only fades, as every step. `useStep` keeps a take until the next one, so it gets `drop`, which forgets it:
the picker calls it half a second after the level has changed, when the step's spring has come to rest: dropped at
once, it could be gone before the new rows read it. A level that the caller changes later without a press
is then there at once. A press the caller does not answer with a new level leaves its take for the next change.

`useBackUp` catches Android's back while its screen is in front, as `PlaceStack.android` and `SearchCover` do with
`useIsFocused`. That hook throws outside a navigator, and stories have none, so `useBackUp` reads the navigation
context as one that may be absent, the way `forms/fields/text/useReveal.ts` does, and counts as in front without it. With a search text it ends the search first: the field is emptied and the caller gets an empty
text, as `SearchCover` does. Otherwise, while the path has more than one crumb, it jumps to the parent. At the first
level without a search it lets back through, so the screen's own guard or the stack takes it. On iOS it does nothing:
a modal page has no back gesture to catch.

Alternative: the caller keys the picker, as `MovePanel.svelte` does. Refused: the component would not know the
direction of a step, and each caller would build the motion again.

### The search

`NameSearch` gets optional props with today's values as defaults, so `FirstAscensionistsPage.tsx` and
`app/map-filter/climbers.tsx` stay as they are: `placeholder`, `label` (Android's spoken name; on iOS the placeholder
is the name, the system's search bar takes no other), `start` (the text the field opens with) and `ref`, the existing
`SearchFieldRef` (`ui/search/SearchFieldRef.ts`). On Android `start` and the ref go to `PillField`, which has both:
Compose takes a text set through the ref only once the field is drawn, so a start text has to be state. On iOS
`NameSearch` answers the ref over the search bar's own commands with `useImperativeHandle` and sets `start` once in
an effect, both through `ui/search/useSearchBar`, which `map/explore/search/SearchRow.tsx` now shares.

The field keeps its own text and reports every key. The picker passes the first `query` as `start`. After that it
writes to the field only when the caller changes `query` to a text the field did not report itself since the last
such write: that is how the field empties when the caller clears `query` after a result was opened, as the PWA's `go`
does. A `query` that lags behind the typing is a text the field reported, so nothing is written over what is typed.
Callers pass the text as reported, untrimmed. The picker's `onSearch` is optional: without it there is no field,
which a story on iOS needs, since Storybook has no title bar.

Because of that, a temporary page shows the picker in the app with fixed rows: `src/temp/picker/PickerDemo.tsx`, with
its route and its link in `src/app/(tabs)/profile/` (`debug.tsx` holds the link). It is where the iOS search field,
the emptied field, fast typing and Android's back are checked, and where the owner tries the picker. #1995 deletes
the page, its route and the link.

### Props

```ts
interface PlacePickerProps {
  /** For a level without rows. A search without a match has the app's own words. */
  emptyLabel: string
  items: PickerItem[]
  onJump?: (crumb: Crumb) => void
  onOpen?: (item: PickerItem) => void
  onPick: (item: PickerItem) => void
  onSearch?: (text: string) => void
  /** The level being shown, the region first. Left out, there are no levels. */
  path?: Crumb[]
  pinned?: PickerItem[]
  pinnedLabel?: string
  placeholder: string
  query: string
  settled: boolean
}
```

### What a person sees change, and how it moves

| Change                            | Motion                                                                                                                          |
| --------------------------------- | ------------------------------------------------------------------------------------------------------------------------------- |
| A row or a crumb is pressed       | The system's answer from `PressableRow` and the app's press effect: grey on iOS, ripple on Android. No motion of our own.       |
| A level opens or is left          | The list steps sideways with a fade (`useStep`, the app's spring, no bounce). Reduced motion: the fade alone.                   |
| The path gets longer or shorter   | The line scrolls to its end with the system's scroll animation. Reduced motion: it jumps. The crumbs themselves do not fade.    |
| The path line leaves for a search | None: it is there or not with the first key, as the rows below change with it. A collapse would move the rows under the finger. |
| Rows for a new search text        | None: they follow the typing, and a move per key would hold it up. `ResultList` does the same.                                  |
| More rows arrive                  | None: they come below the shown rows, which keep their place. A fade for each would flicker while syncing.                      |
| Loading rows turn into rows       | None of our own: the same row draws both, so nothing changes place. The placeholder's shimmer stops with reduced motion.        |
| A notice appears                  | `ContentNotice`'s own fade (`useLayoutMotion`), which jumps with reduced motion.                                                |
| A row becomes pickable or not     | None: the caller decides it with the data, not on a press.                                                                      |

### Tests first

`placed.ts`, `cells.ts`, `spoken.ts` and `item.ts` (`keyOf`) are written test first, in Node, and so is the sideways
case of `travel.ts`. The components have no component runner: their stories are the check, on the
simulator and the phone.

## Risks / Trade-offs

- [The path line is a control of our own on iPhone] → chosen by the owner; it follows NN/g's rules for crumbs on a
  phone and is checked with VoiceOver and TalkBack.
- [`BackHandler` beside a screen's leave guard] → the last handler registered answers first, and a parent's effect
  registers after its child's, so a screen's guard can answer before the picker. Tried on the phone on the temporary
  page, and named for #1995 and #2002, whose screens decide the order.
- [FlashList in a sheet on Android] → it is a React Native list with `nestedScrollEnabled`, as `PlaceList`; the story
  with 500 rows is tried on the phone.
- [The search field is missing in iOS stories] → the states of a search are shown by their rows; the field itself is
  checked in the app, on the temporary page and on the map filter's page of climbers.
- [`useStep` gets a second axis] → its callers (`RouteScreen`, `TopoViewer`) pass none and keep today's motion;
  `travel.test.ts` holds both.

## Added while building

- One kept order covers both lists (`rows/lists.ts`, `rows/usePlaced.ts`). A group of rows listed first that arrives
  after the others still moves them: the caller gives both lists together, as the PWA's callers do.
- `search/useFollow.ts` holds the field's ref and the follow rule. A text the field reports that is the caller's
  `query` already starts the rule anew, so an emptied search is written after the field was emptied and typed in again.
- The list, the notice and the path line add the safe-area insets at the sides, and at the end where iOS does not add
  them itself (under a path line) and on Android. The notice's room is `flexGrow` there, else the scroll view's measured
  height less the bars iOS adds.
- `ui/search/useSearchBar.ts` is the title bar's field as a `SearchFieldRef`, shared with the map's `SearchRow`.
