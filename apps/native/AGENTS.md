# grnyte native

The Expo app (`@grnyte/native`), beside the SvelteKit PWA. It syncs through PowerSync on op-sqlite and reads
with TanStack DB collections, both from `@grnyte/shared`.

## Rules per area

Rules for one area live in `.claude/rules/` and load once a matching file is read. Open the file yourself before you
write such code elsewhere or in a new file, before you review a diff of it (`git show` loads nothing), before a build,
and where rules do not load at all:

- `forms.md`: every form, field, text input and keyboard question, the user's decisions on forms included.
- `navigation.md`: routes, stacks, tabs, title bars, the sibling bar.
- `android.md`: Expo UI's Compose parts, in `*.android.*` files.
- `map.md`: maps, markers, map sheets, search and filter.
- `guidebook.md`: ascents, routes, areas, blocks, the profile and the feed.
- `start.md`: splash, welcome page, signed-out pages.
- `builds.md`: native builds, Release builds, dependencies, the root's `patches/`, over-the-air updates.

## Layout

By concern, no barrels. What a module does stands in its own comments; this is where to look, and what to use:

- `src/app/`: expo-router routes. Every file here is a route, so a component taken out of one goes to another folder.
- `src/start/`: what the root layout shows around the screens, the splash included. `SignedIn.tsx` is the one provider
  of the database and the collections.
- `src/shell/`, `src/siblings/`, `src/accessory/`: what the tab navigator is built from, and the bar that steps
  through siblings.
- `src/ui/`: toasts, notices, sheets, the confirm step, pills, press effects, motion. Its `README.md` says what there
  is, where a platform difference lives and how to write one. `search/NameSearch` is the search of a page's list (the caller names what it searches),
  `sheet/DetailsSheet` details that never cover what they belong to.
- `src/button/`: the round buttons and the way back. `src/icons/`, `src/theme/`: see "UI".
- `src/forms/`: every form and field. `src/app/(modals)/` holds their routes.
- `src/map/`: every map draws on `BaseMap.tsx`; `picker/` picks a spot (`PickerPage` is the page
  of such a map, `SpotPage` the one that picks), `place/` is the open place.
- `src/picker/`: `PlacePicker` picks a place of the guidebook, level by level or by a search. It holds no data: a
  screen gives it the rows and the path. `region/useRegionPlaces` reads them for one region, with the rows of a level
  and a search.
- `src/move/`: the page that moves an area, a block or a route, or several of one list (their numbers with commas in
  the address): what may go where (`rules.ts`), and `device/` stores the move with its Undo.
- `src/select/`: the select mode of a place's list: its rules (`selection.ts`), the mark before a row and the words at
  the heading's end. `PlacesProvider` holds the ticks, so that they outlive the move page.
- `src/areas/`, `src/blocks/`, `src/route/`, `src/ascents/`, `src/profile/`, `src/favorites/`, `src/feed/`: one part of
  the guidebook or logbook each, with its reads, rows, pages and `form/`. `profile/Avatar` is every
  climber's letter on a disc; `null` is someone who can no longer be named.
- `src/inbox/`: the notification inbox. `row/InboxRow` draws one notification from an `InboxRowView`, on the feed's
  card and head (`feed/entry/sentence/EntryHead`). `page/` is the feed's list with them, and `page/leads.ts` says where
  each one leads: a page the app gets takes the place of its gap there. `way/` is the bell on the feed.
- `src/merge/`: the form that folds an area, a block or a route into the one that stays, one for all three.
- `src/actions/`: the action row and more menu of every place and route screen, and who sees what in them.
- `src/topo/`, `src/media/`: topos, whose `RowTopo` stands for a block or a route in its row; photos and videos.
  `media/sources.ts` is the one place that builds an image request: a screen passes files (`FILE_SQL`, `toMediaFile`)
  to `MediaGrid` and opens `/media/[id]` with the ids it pages through.
- `src/markdown/`: somebody's Markdown. A screen draws `Markdown` (`preview` for two lines in a pressable row) or
  `CollapsibleMarkdown`, and `names/WithReferences` reads the names for any other text. The parsing and safety
  rules are the PWA's, from `@grnyte/shared`.
- `src/loading/`: placeholders shaped like the content they stand for. A screen wraps itself in `LoadingScreen`, passes
  text through `LoadingText`, images through `LoadingImage` and list rows through `Row`, so the loading and the
  loaded state share one tree and one height.
- `src/account/`, `src/settings/`: the signed-in person (`useReader()`: id, units, what they may do per region) and
  their grade scale (`useGradeOf()`, `useGradeScale()`).
- `src/regions/`: the regions the person belongs to and a region's page with its members, read-only so far.
- `src/handoff/`: what a guidebook screen writes or hands to another app: favorite, share, directions, copy.
- `src/i18n/`: the app's language, a moment as "3 hours ago" (`ago.ts`), and a story with every shared format.
- `src/feedback/`: the vibrations, one function per meaning. Call it in the press itself, never after an answer.
  `saveFailed` is the exception: the answer is what it reports.
- `src/pages/`: `onTab(path)` turns a web path into the app's on the tab that shows, and `missingNotice` says why a page
  has nothing to show.
- `src/auth/`, `src/sync/`, `src/push/`, `src/update/`: plain `.ts` rules with Node tests, and the signed-out pages in
  `auth/screens/`. `src/sync/native.ts` is the one module of sync that touches the device; no Node test loads it.
  `useSignedIn().write(name, args)` (`sync/write/direct.ts`) sends a mutator straight to the server and answers saved,
  refused or offline. It is for a write where the PWA sends it online only too (a parking spot, a topo photo, photos
  attached, a region's name and members): whatever the PWA queues belongs in the queue (`nativeQueueable`). The pull
  request with the first native caller of a mutator notes that build on the mutator in `apps/web`.
- `src/temp/<name>/`: temporary screens, each deleted by the issue that brings the real one. No `src/temp/`
  folder imports another; `src/app/` passes what one needs from the other. Nothing outside `src/temp/` and
  `src/app/` imports from it, so deleting a folder removes its mechanics whole. One exception goes with
  `src/temp/debug/`: the transport switch in `sync/start.ts` and `marks` in `sync/native.ts` exist only for it.

Import the shared library as `@grnyte/shared/<path>`, never through its `#` aliases.

## Copy and language

- Copy is `m.some_key()` from `src/paraglide/messages`, never the catalogue's JSON. That folder is ignored and compiled
  whenever Metro, Vitest or `npm run check` starts. After a catalogue edit beside a running Metro,
  `npm run generate:paraglide -w @grnyte/native`.
- The language is the system's for the app: `getLocale()` from `src/paraglide/runtime` answers it; pass it to the
  shared formatters.
- It can change while the app runs. The React Compiler keeps a message for as long as its component is mounted, so
  whatever shows text is keyed by the language, close to the root: `Stack`, the notices and each signed-out page
  (the screen inside its route, never the signed-out layout, which holds the flow's state).
  Key the text, not a component that holds state or opens the database. A constant holds `m.key`, not `m.key()` (lint).
- A new message that needs another `Intl` API than the shared formatters use has to be tried on a device. Hermes has
  `Collator`, `DateTimeFormat` and `NumberFormat` (no compact notation on iOS); `src/i18n/intl.ts` adds four more.

## Commands

From the repo root:

- `npm run test:run -w @grnyte/native`: vitest in Node. There is no component test runner: logic is tested in Node,
  the start with the real auth client over a fake `fetch` (a hand-written auth fake kept a session the real client
  drops), and components and screens are checked in Storybook on the simulator and on devices.
- `npm run check -w @grnyte/native`: `tsc --noEmit`, after it has written the copy and Storybook's list of stories.
- `npm run storybook -w @grnyte/native`: Metro with Storybook, which a debug build then opens in place of the app. It
  needs the same `EXPO_PUBLIC_*` addresses as the app's Metro.
- From `apps/native`, `npx expo export --platform ios` (and `android`) bundles without a native build: the
  quick check that every import resolves through Metro.
- Metro and builds read `.env` when they bundle. With the values in the environment instead, set `EXPO_NO_DOTENV=1`:
  in a worktree always, which has no `.env` and needs none, because an agent shell already holds the names in
  `.env.example`. Never ask for the file to be copied.
- Metro started with `CI=1` does not watch files: after an edit it serves the old bundle until it is restarted.

## UI

- **Research first.** Before building, changing or proposing UI, run `/ux-research`: Apple's and Material's guidelines
  and Nielsen Norman Group, then how well-known apps solve it. The first sketch or plan the user sees has its table of
  the pages opened and every point where the design differs from them. No table: the design is not ready to build. How
  to research stands only in the skill.
- **Native first.** Before building a control, look for it in this order: Expo Router's native navigation
  (stacks, tabs, sheets), `@expo/ui` universal components, `@expo/ui` SwiftUI or Jetpack Compose components,
  React Native core, and only then something custom. The `expo-ui`, `expo-native-ui`, `expo-router`,
  `expo-design-system` and `expo-animation` skills come before any new design. A custom control names in its
  hand-back the native one that did not fit.
- **Compare with the PWA.** Every proposal or fix for native behaviour says what the PWA does: read its code first.
  For a screen, list every difference in behaviour, texts, states, field order and styling as fixed, on purpose or
  open, before building it and again before hand-over.
- **Story first.** A reusable component gets `<Name>.stories.tsx` beside it, one story per state, before a
  screen uses it. `src/stories.test.ts` fails for a component without one. `src/app/` and `src/temp/` are exempt,
  and so is a part that only modules of its own folder import, once a story there shows it or its parent.
- **Verify with `/grnyte-verify-native`** before handing back a new or changed screen or component.
- **Forms** follow the user's decisions in `.claude/rules/forms.md`, and an exception needs their approval first.
- **A grade is always its badge** (`GradeTag`, or `GradeChip` in a field), never plain text beside a name. What is read
  out says it in words, and so do a system menu that takes nothing but text and the profile's hardest grade, which has a
  card of its own. The map filter's range (#1592) still has to follow. A route without a grade has the grey badge with a
  dash, read out as "No grade" (`gradeWords`): ask `useGradeOf()` for every route, it waits until the grades have
  arrived. A climber's own opinion has no badge without a grade.
- **Color and text.** `useTheme()` answers the color roles of the appearance that is on, as hex values. Draw no color
  literal outside `src/theme/`, except the map's own in `map/style.ts` and the photo viewer's, which is black and
  white in both appearances. Text in the default color goes through `ThemedText`: plain `Text` is black on iOS in dark
  too.
- **Long lists.** A list that can get long is a FlashList; one with a small limit, like the 50 results of the search,
  builds its rows a few at a time with `useBuildSteps`; a short one is an Expo UI list. ESLint refuses a new
  `FlatList` or `SectionList`, and a `LinkCard` of more than 20 rows warns in development. Nothing catches a `.map()`
  of your own. `AscentList` stays a `FlatList`: the profile's grows only with "Show more", and its rows move without
  code of their own. Copy `src/map/place/list/`: a FlashList hands the component of a row to another one, so a row
  with a photo or a fade is keyed by its item, and what a row shows of its neighbours is part of its item. Before its
  rows change it needs `prepareForLayoutAnimationRender`, or it scrolls to keep the visible ones in place. The place
  of a row moves by a Reanimated transition (`useSlide`), since an animated style would be a frame late.
  `src/ui/group.ts` draws a rounded group for a long list.
- **Size.** A layout that changes with the window reads `useWindowSize()`, never a width of its own, the device or the
  orientation.
- **Press.** Every row, and every link on a line of its own, takes `PressableRow`; one with links or buttons inside
  takes `usePressEffect` with `PressGround`, as `ToggleRow` does. Every button, photo and avatar drawn by the app
  takes `PressableButton`; one whose ground or touch area is a view of its own takes `useButtonPress`, as `Chip` does,
  or `useRipple` for Android's ripple in a part of it. Glass answers by itself, so nothing dims it. Dozens of them on
  one screen take a plain `Pressable` (`EmojiCells`).
- **Buttons.** Inside a form or another `Host` it is `src/forms/actions/FormButton`; elsewhere
  `src/auth/ui/ActionButton`, which brings the `Host` (on Android `FormButton` has its own).
- **Motion.** New motion uses the spring in `src/ui/motion/`, without bounce. With reduced motion it jumps. Colors may
  use a Reanimated transition instead, with duration 0 under reduced motion. Only the welcome page's logo passes its
  target, and a pressed button as it springs back, by less than one can see. Content that slides to a sibling's takes
  `useStep` and `Stepped` (`step/`), with the bars outside of it; with reduced motion it still fades, without travel.
- **Icons.** `<Icon name>` draws a name of the shared list (`@grnyte/shared/theme/icons`), `filled` for an active
  state; a native control (toolbar button, menu) takes `nativeIcon(name)`. After changing the list run `npm run icons
-w @grnyte/native`, which writes `generated.ts` and `drawables.ts`, the only importers of lucide and of the Material
  Symbols. The package ships outlines only: `npx add-material-symbols --fill -o assets/icons <name>` fetches the
  filled drawing a new `filled` name needs. A drawing that Material lacks goes there too, drawn by hand, also where
  its filled one is the outline again (`dynamic_feed`). On Android an icon that is new in an over-the-air update, and
  any from Metro, is drawn in JavaScript, which takes about twice as long: judge its speed in a Release build. An
  update must not rename or move a drawing, the package that ships it included, without a new build: it would stay
  empty.

## React Compiler and worklets

- **React Compiler is on** (`experiments.reactCompiler`). Write no `useMemo`, `useCallback` or `memo` without a
  measurement that asks for it. The `react-hooks` lint preset reports code the compiler has to skip. The
  `'use no memo'` directive opts one function out and needs a comment saying why.
- It does not hold a value built in the component from a helper call with an object argument: the layout of a large
  region ran on every render until `useMemo` held it. For costly work read the compiled module
  (`<Metro>/apps/native/src/<file>.bundle?platform=ios&dev=true&transform.reactCompiler=true`) before trusting it.
- The worklets plugin turns a `function` with `'worklet'` into a `const`, which is not hoisted, and the lint's
  sorting moves a private helper below the exported function that calls it. The app then stops when the module
  loads, and no Node test sees it. A module's worklets do not call each other, or they are `const` arrows in order
  (`media/viewer/page/zoom.ts`).
- Inside a hook the React Compiler lifts a callback, such as a `forEach` body, out of the gesture's worklet, and the
  touch then crashes ("Tried to synchronously call a Remote Function"). Use a loop, or a module-level worklet.

## Facts that cost time once

- Hermes has no `crypto.randomUUID`, which `src/polyfills.ts` adds, and no `toSorted`: write `[...list].sort()`. Node
  tests pass either way, so only a device shows such a gap.
- A watched query still holds its older answer at the moment a stream reports synced. Read once with
  `getOptional` after `hasSynced` where the answer decides something (the missing-profile sign-out).
  A page that says why something is missing reads through `useRead` (`src/sync/read/`), which reads again then.
- `useQuery` hands out the rows of the query before with `fetchReason: 'settings-changed'`: never join those with new
  parameters, such as another filter.
- For "is the app offline", ask `isOffline` (`src/sync/read/offline.ts`), never `connected` alone, which stays
  true on a connection that a network change has killed.
- The file module writes only under the documents and cache folders: a path anywhere else fails with
  "Missing 'WRITE' permission".
- A Compose list does not scroll in Android's sheet: a sheet's page is a `SheetForm`.
- A drag inside a sheet needs a `react-native-gesture-handler` pan that starts at once (`GradeThumb`): the sheet takes
  React Native's own touches as soon as the finger slants. On Android the `GestureHandlerRootView` goes around the
  `ScrollView`, and what is dragged inside an `RNHostView` is `focusable`, or it gets no touch.
- On Android a `SafeAreaProvider` ignores `pointerEvents` and takes every touch. Put the content inside it, never the
  provider over the content (`src/ui/pill/PillHost.tsx`).
- Android gives TalkBack no link when a `Text` holds nothing but one: put the role and `onPress` on a `Pressable`
  around it (`CreditsSheet`).
- A dashed border with round corners turns solid on Android after a new display density and needs the density as `key`
  (`DrawRow`).
- A screen reader finds what lies on top, touchable or not: a view over the whole map took the place of the row's
  buttons.
