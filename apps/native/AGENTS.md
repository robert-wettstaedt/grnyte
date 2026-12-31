# grnyte native

The Expo app (`@grnyte/native`), beside the SvelteKit PWA. It syncs through PowerSync on op-sqlite and reads
with TanStack DB collections, both from `@grnyte/shared`. Until the real screens land it holds the sync
start and temporary screens only.

## Layout

By concern, no barrels:

- `src/actions/`: the action row and more menu of every place and route screen. `rules/` says who sees what and what an
  entry is called; `tile/` draws both as native buttons: tiles with the word under the icon on iOS, Material's buttons on Android.
- `src/app/`: expo-router routes. `_layout.tsx` wraps everything in the theme (`src/theme/AppTheme.tsx`), runs the
  start guard and puts the screens into `src/start/SignedIn.tsx`, the one provider of the database and the collections.
  The root, the tabs and each tab's stack name an `anchor` in `unstable_settings`, or a page opened by a link from a
  closed app has no way back; `src/start/links.test.ts` holds the pages such a start puts in the stack.
- `src/app/(tabs)/`: the three tabs, each a stack. `_layout.android.tsx` is the Android navigator: headless tabs
  as a pill, or a rail from 840 dp wide and 480 dp high. `TabItem` keeps both looks of a tab and fades between them. Its touch area is larger than its
  indicator, so the ripple is a child's (`useRipple` in `src/ui/`): `Pressable` draws one only over all of itself. `_layout.tsx` is the iOS one: `NativeTabs`, with the
  username's first character on a tinted disc as the Profile icon (`assets/avatar/`, drawn by
  `scripts/profile-avatars.mjs`). Every scrolling page in a tab pads its content by
  `useBarInset()`, which is 0 on iOS, where the first scroll view of a tab is inset by the system.
- `src/start/`: what the root layout shows around the screens: the signed-in account's providers, the choice between
  the app and the profile step (`Screens.tsx`), and the retry page. A component taken out of a route goes to a folder like this one, because every file in `src/app/` is a route.
- `src/ui/`: the toast, the notice of a refused write, the view for missing content (`ContentNotice`), the sheet (`Sheet`), the confirm step, the status pill and the bubble, and `README.md`: where a platform difference lives and
  how to write one.
- `src/ui/press/`: how a row answers a press. Every row, and every link on a line of its own, takes `PressableRow`; one with
  links or buttons inside takes `usePressEffect` with `PressGround`, as `ToggleRow` does. On Android that is a ripple in the
  row's round corners, on iOS a ground that comes at once and fades after the finger has gone, also with reduced motion.
  Every button, photo and avatar drawn by the app takes `PressableButton`: the same ripple in its own shape, on iOS it dims and
  shrinks a little. One whose ground or touch area is a view of its own takes `useButtonPress`, as `Chip` does.
  Glass answers by itself, so nothing dims it. Dozens of them on one screen take a plain `Pressable` (`EmojiCells`).
- `src/shell/`: what the navigator is built from, with stories. A layout that changes with the window reads
  `useWindowSize()`, never a width of its own, the device or the orientation.
- `src/siblings/`: the bar that steps through siblings and holds a screen's primary action. A screen passes it
  `toSheetNav` over `summaryOf` its siblings, and the map sheet passes `hidden`. Its parts are Expo UI on Android.
  A page in the tabs gives it to the tab bar with `useHold` (`src/accessory/`): on iOS it is the tab bar's
  accessory, unless `useFloats()` says that the window is wide, with the tabs at the top, and on Android it takes the tab bar's place.
- `src/app/(modals)/`: every form, presented as a modal over the tabs. A form with steps is a folder with its own
  stack. The page is `src/forms/FormScreen.tsx`; the question before input is discarded is `useLeaveGuard(dirty)`,
  called where the form's values live: the page itself, or the steps' `_layout.tsx`, so it covers every step.
  A page that edits one value of the form keeps it to itself until Done and asks with a guard of its own. It is left by
  an X on iOS and the back arrow on Android, as in the systems' calendars: `StepBar` is its
  bar with the guard, `TextStep` the whole page for a long text, and `useOpenStep` opens it. A form about a row of the device reads it with `useFormRow`, and shows
  `FormWaiting` until it is there and `FormNotice` when there is no form to show (`src/forms/row/`). While waiting
  the form shows its real fields from the contexts' seed values, disabled and dimmed through `FormScreen`'s `waiting`, and its bar's action is replaced by `WaitingIndicator` after 500 ms (`src/loading/waiting/`).
  Links open a form's first step only: a later step has no Cancel. It saves through `useQueuedSave`
  and `saveQueued` (`src/forms/actions/`): store the write, wait a moment for the server, keep a refusal on the form.
  Its fields come from `src/forms/fields/`: rows of
  a SwiftUI form on iOS, Material filled fields on Android. `TextField` takes text; `NumberField` a number, set in a
  sheet where a `step` is given; `DateField` an ISO day; `GradeField` a grade; `RatingField` one to three stars;
  `ToggleField` on or off; `ChoiceField` two or three short options side by side, `MenuField` every other choice;
  `AscentTypeField` how an ascent went, as the web's tiles; `PageField` a long text, typed on a page of its own whose
  body is `TextPage`; `TagsField` a route's tags, chosen on a page whose body is `TagsPage`, where the form still brings the
  page itself, as `TextStep` is. `FirstAscensionistsField` who climbed a route first, chosen or added on a page whose body is
  `FirstAscensionistsPage`: there the form brings the page, the region's people and the search's state. Rows that are chosen
  beside others take `selectable` (`tags/`), in the map's filter too.
  Where someone else changed a field meanwhile, `ConflictField` (`src/forms/conflict/`) stands right
  below it: who and when, and the choice between both versions. An edit form gets all of it from `useEditForm`, as
  `EditSteps` does: the choices, the `subtitle` that says once what happened, what the next save replaces, and a `version` for each field,
  which lets a `TextField` or a `PageField` fade over when its value comes from outside. That a field is in a conflict is its `conflicting`.
  Once a save was refused for a conflict, the form also takes over what others changed in the fields without a choice, with
  `takeOver` (`@grnyte/shared/forms/takeOver`): a moment later, when the rows stand still again, and lists entry by entry, for which the form names its `lists`. A page or a sheet of a field that
  keeps a draft calls `useEntering` (`src/forms/edit/state/`), so that its field waits until the draft is done. A text field does so while it has the focus. A form that opens a refused write (`src/forms/refused/`) gets its id as `restore` from the notice's Open button, once
  `openHref` (`src/ui/refusals/`) names the write. An edit form wraps its read in `withRefused` and
  hands the `refused` it answers to `useEditForm`, which shows the values and the reason, and whose save clears the notice. A form for something new does
  that itself with `keptRefusal`, `reasonOf`, `useReopened` and `saveAgain`. What comes in an open form fades in, and a `FieldGroup` with `moves` slides to its new place.
  Related fields that share a card until one of them has a conflict go into `FieldCards`. What a form is about, such as a route, is its `about`, a card above the fields.
- `src/icons/`: `<Icon name>` draws a name of the shared list (`@grnyte/shared/theme/icons`) as the platform's
  symbol where the list gives one, else as Lucide; `filled` marks an active state. On Android that is a native image where the
  build holds the drawing, which takes about half the time of the path in JavaScript that Metro and an icon new in an
  over-the-air update get: judge its speed in a Release build. An update must not rename or move a drawing, the package that ships it included, without a new build: it would stay empty. A native control (toolbar
  button, menu) takes `nativeIcon(name)`. After changing the list run `npm run icons -w @grnyte/native`, which
  writes `generated.ts` and `drawables.ts`, the only importers of lucide and of the Material Symbols. The package
  ships outlines only: `npx add-material-symbols --fill -o assets/icons <name>` fetches the filled drawing a new
  `filled` name needs. A drawing that Material lacks goes there too, drawn by hand, also where its filled one is the outline again (`dynamic_feed`).
- `src/theme/`: `useTheme()` answers the colour roles of the appearance that is on, as hex values: the system's
  colours with grnyte's violet on iOS, a Material palette from the violet on Android. Draw no colour literal
  outside it, except the map's own in `map/style.ts` and the photo viewer's, which is black and white in both appearances, and text in the default colour through `ThemedText`:
  plain `Text` is black on iOS in dark too. `brandArt.ts` holds the colours of the logo and of the welcome page's
  rings: they are the brand's own, so the same on both platforms.
- `src/auth/`, `src/sync/`, `src/update/`: plain `.ts` rules with Node tests. `src/sync/native.ts` is the one
  module that touches the device (key store, files, app state, network state, native crypto); no Node test loads it. It also defines the
  background task that sends the queue, and raises the refusal notification and the reminder of unsent changes.
- `src/loading/`: placeholders shaped like the content they stand for, for content whose shape is not known yet
  (first ascensionists, search results). A screen wraps itself in `LoadingScreen`, passes text through `LoadingText`,
  images through `LoadingImage` (`image/`) and list rows through `Row` (`row/`), so the loading and the loaded
  state share one tree and one height. Fixed forms do not use placeholder rows: they show their real disabled
  form with one delayed `WaitingIndicator` (`waiting/`: `useDelayedTrue`, `WaitingIndicator`, 500 ms delay,
  10 s slow note).
- `src/feedback/`: the vibrations, one function per meaning. Call it in the press itself, never after an
  answer. `saveFailed` is the exception: the answer is what it reports.
- `src/handoff/`: what a guidebook screen writes or hands to another app: save a favorite, share a link, open
  directions, copy a text. `open.ts` and `useCopy.ts` touch the device; the rest are plain `.ts` rules with Node tests.
- `src/button/`: the round buttons of the app. A new stack with title bars takes `backBar` in its `screenOptions`: on
  Android the system's back arrow has no ground, unlike the app's own. The round ground behind Android's close
  and back buttons is a decision and stays, though Material allows one filled button per bar (`interface/native-headers`).
- `src/i18n/`: the app's language (`locale.ts`), a moment as "3 hours ago" (`ago.ts`), the `Intl` APIs Hermes lacks
  (`intl.ts`) and a story with every shared format.
- `src/map/`: the base map every map draws on (`BaseMap.tsx`), its style, in `tiles/` the tile policy
  and its setup, which whatever asks for tiles imports, and, in `src/handoff/`, the directions handoff as plain `.ts`
  rules. Later map layers go into `BaseMap` as children.
- `src/map/picker/`: `LocationPicker`, a map to pick a spot on. It moves under a fixed pin, and `ref.view().center` is the
  spot as `[lat, long]`. `start` is read once, so show it only when the saved location is known. `onMoved` says that the reader
  chose: until then save the location as it was loaded, not the camera's. Its page has to be in `locating`
  (`map/place/surface.ts`), or no position arrives there. On Android it draws into a texture: the default surface leaves a
  black strip on the page it goes back to.
- `src/markdown/`: somebody's Markdown in native text and views. A screen draws `Markdown` (`preview` for two lines
  in a pressable row) or `CollapsibleMarkdown`; both take the stored text and read names and grades from the device.
  `MarkdownText` is the renderer below them. `names/WithReferences` reads the names for any other text. The parsing and
  safety rules are the PWA's, from `@grnyte/shared`.
- `src/profile/`: the signed-in person's page: `ProfileHeader`, the header of their list of ascents, and its numbers (`numbers/`). `useNumbers()` answers each as a value,
  on its way or unavailable, because a 0 may only show once ascents and routes have synced. `Avatar` is every
  climber's letter on a disc, in rows too; `null` is someone who can no longer be named.
  `routes/useRouteRows.ts` reads the routes a section lists, by their ids and with their photo: pass the ones that show.
  `routes/useFirstAscents.ts` gives the ids and years of the person's first ascents.
  `routes/RouteCard` shows the first six with a last row that leads to all of them, below a `ProfileSection` title that
  takes a control as its child.
  What a section counts comes from the shared `entities/logbook/ascent/summary/`, which takes `countedOf` the logbook's days.
  The calendar's counts are `dayCounts` in `days.ts` beside it, which takes the days themselves.
- `src/favorites/`: `useFavorites()`, the signed-in person's favorites, newest first: areas and blocks as rows, routes as ids for
  `useRouteRows`. `all` also names those whose object is gone, and is `undefined` until everything has synced.
- `src/areas/form/`, `src/blocks/form/`: the forms that edit an area or a sector and a block, opened from the place's more
  menu (`usePlaceMenu`). Each brings its read, its save, who may edit and its texts to `src/forms/edit/`, the form for a name and a
  description. A block's location is one more value of it, `pin` (`src/blocks/form/location/`: its rows in `section/`, the page
  with the map in `LocationMap`, which "Move on the map" shows too). When someone else moved it too, `section/both/` shows
  both versions on one map, always in the same order, so that a switch moves nothing. A page over a form brings its own
  layers and credits routes (`LayersPage`, `CreditsPage`, `useMapSheet`): Explore's take the open place's sheet away.
  `src/route/form/` edits a route, from the more menu of its page, and is built from `src/forms/` itself.
- `src/ascents/`: an ascent as every screen reads and draws it: the read (`ascent.ts`), how a type looks and reads
  (`types.ts`, the form's tiles too), how the reader did on each route (`useOwnTypes()`, which every list of routes in the
  guidebook hands its rows as `type`), the row that opens in place (`row/AscentRow.tsx`) and asks before a delete
  (`row/askDelete.ts`), the same row for a list of one climber's own, which leads with the route
  (`logbook/LogbookRow.tsx`), the signed-in person's ascents by day with their routes (`logbook/useLogbook.ts`) and as the
  profile page's lines (`logbook/page/`), the list both kinds of page show (`list/`, with a route's filter), the read of a
  route's ascents with their page (`screen/`) and the form that logs or edits one (`form/`): one page, whose values and
  save come from `AscentSteps` or `AscentEditSteps`. `form/device/` reads and saves both and turns a refused one into a
  form's values (`refusedAscent.ts`), which `opened.ts` reads with the row, and `deleteAscent.ts` deletes one.
  `form/conditions/` holds the temperature's field, which stores whole Celsius and shows the reader's unit.
  `src/route/` holds the grade tag and the stars that rows share, the line that names a form's route, the route's page
  (`page/`) with what it reads (`data/`), what its parts and the map's place sheets start with, the heading, the note and
  "Belongs to" (`section/`), the last row of a group that shows only some (`section/SeeAllRow`), a route as a row of a
  `LinkCard` with its grade, stars and type at the end (`row/`, `routeLink`), `chart/`, the bars per grade (`GradeBars`:
  the page around it needs a `GestureHandlerRootView` for the slide), and `votes/`, the grades climbers gave a route.
- `src/account/`: the signed-in person as a screen's rules read them (`useReader()`: id, units, what they may do per
  region, and `ready` once that is read). Their grade scale is in `src/settings/`.
- `src/pages/`: `onTab(path)` turns a web path into the app's on the tab that shows, and `missingNotice` says why a page
  has nothing to show. A new page with a link of its own goes into `src/app/+native-intent.ts` too.
- `src/feed/`: the feed's entries. `entry/FeedEntry.tsx` is the frame each one has: avatar, sentence, counts and time.
  `card/EntryCard.tsx` is the card around the whole of it, so nothing inside has a ground, corners or a margin of its own:
  a row is parted by `rows/RowLine.tsx`, and an `OpeningRow` without a `ground` stands in a card.
  The sentence comes from the shared `eventCard`; what the entry is about goes in as children.
  `ascent/AscentEntry.tsx` fills it with the ascents, their claim and the photos. An ascent is an
  `OpeningRow` (`ascents/row/opening/`): the arrow, the note, the photos and the motion of a row that opens in place.
  `place/PlaceEntry.tsx` fills it with new or changed areas, blocks and routes, each a row that opens it.
  Both put their rows into `entry/RowsEntry.tsx`, which places the claim, the photos and the reactions. `place/map/StillMap.tsx`
  is the still map with room for marks on it, used by a new block, by a changed position (`change/location/`) and by both
  versions of a block's location in its form, which keeps `edges` of its own free for the names: only finished
  pictures are kept, since a snapshot dies with its first tile that fails.
  Everything else is an
  `entry/PlainEntry.tsx`: the sentence and added photos. `entry/edit/EditEntry.tsx` stands around each of them: an edit
  nobody reacted to is one small line on the page that opens into a card. `rows/` holds what the rows of
  every kind of entry share. `change/` lists what an edit changed: `changed.ts` says per place what there is to show, and
  `ChangesRow.tsx` is the row at the end of an entry's rows that opens it in a sheet. A changed text (`change/text/`) shows
  only its edited places; two texts are compared in the open sheet (`changeOf`), never for the list, since that takes
  time. A reference in it is compared by its token and named last (`textOf`).
  A changed topo (`change/topo/`) shows its photo with the lines the edit left and the earlier ones dashed. The open sheet reads
  all its topos at once and waits for that answer, so no row moves (`WithTopos`).
  `data/useFeed.ts` is what the page needs of the device: the entries, what is new, the next page and the saves.
  Its rules are plain functions beside it.
  `reaction/ReactionBar.tsx` is the row of emoji under each ascent: it reports what the reader holds from now on and saves
  nothing. `card/FeedCard.tsx` gives an entry the look of its kind, and `target.ts` beside it says what that is and where
  the entry leads. `page/` is the page: `items.ts` turns the entries into rows under a heading per day, and `useTop.ts`
  holds new entries back while one reads further down.
- `src/push/`: this phone's push registration as plain `.ts` rules, and the ask card.
- `src/media/`: photos and videos. `sources.ts` is the one place that builds an image request: the account's token
  for the app's own images, the `Referer` for the video host, and the account in the cache key. `AccountMedia`
  provides it as `MediaContext`; a screen passes files (`FILE_SQL`, `toMediaFile`) to `MediaGrid` and opens
  `/media/[id]` with the ids it pages through. The viewer's bar is the system's own (`viewer/bar/viewerBar.tsx`
  fills it): only its contents fade, since a hidden header starts an iOS modal over.
- `src/auth/screens/` and `src/auth/ui/`: the signed-out pages and the profile step, and what they are built
  from. A screen takes its flows as props, so its stories run without a server; the routes pass the real ones.
  `AuthPage` is `FormBody` with the page's action pinned to the bottom (`ui/pinned.ts` says when it scrolls instead);
  the fields are the forms' `TextField` with a `kind` (`text`, `email`, `password`, `newPassword`, `username`, `code`)
  and `ChoiceField`. A button inside a form or another `Host` is `src/forms/actions/FormButton`; elsewhere `ActionButton`,
  which brings the `Host` (on Android `FormButton` has its own).
- `src/auth/screens/welcome/`: the welcome page. One clock in seconds drives all of it (`useClock.ts`, held by the
  route): `timeline.ts` and `rings.ts` are pure functions of that time and `place.ts` of the page's layout, each
  with Node tests, and `rings.test.ts` draws the real shader with `canvaskit-wasm`. A story shows any moment by its
  clock. Nothing of the page shows before it has read its own layout, which is final only once both native buttons
  have their height. `rock/` holds the touches on the logo. A knock's wave runs on the page's clock; the pull, the
  press and a knock's light do not, since they answer a finger also while the clock stands.
- `src/start/splash/`: the splash and the way out of it. The root layout holds it, and whatever a start shows first
  ends it with `endSplash()`, or the app stays behind its splash for good: the welcome page, `TryAgain` and
  `SplashExit` over the signed-in app do today. A page whose logo moves stands still until `endSplash()` answers.
  `SplashExit` plays the takeover on a plain start only; its fade is a fixed curve, since a spring has no fixed end. The
  image comes from `scripts/splash.mjs`. `placeSplash` in `app.config.ts` keeps iOS from showing the logo twice on a
  foldable. A development build shows the splash differently: judge its look in a
  Release build, or in a debug build with its bundle built in.
- `src/logo/`: the logo drawn from its shapes, so that its faces can take light. A test pins `faces.ts` to
  `apps/web/static/logo.svg`.
- `src/app/signed-out/`: the signed-out pages as a stack of their own, shown by `src/start/SignedOutStack.tsx` while
  nobody is signed in. Each root stack guards the other's routes, and `src/start/routes.test.ts` fails when a root
  route is missing from the signed-out stack's list, where it would be open. What the flow holds between two pages
  lives in memory in `src/auth/signedOut/`, never in route parameters; `next.ts` decides the pages after a step.
- `src/temp/<name>/`: temporary screens, each deleted by the issue that brings the real one. No `src/temp/`
  folder imports another; `src/app/` passes what one needs from the other. Nothing outside `src/temp/` and
  `src/app/` imports from it, so deleting a folder removes its mechanics whole. One exception, to go with
  `src/temp/debug/` (#1150): the transport switch and `reconnect` in `sync/start.ts`, and `marks` in
  `sync/native.ts`, exist only for the debug screen.
- `src/settings/`: the settings page's rows (`SettingsForm`), the gear that opens it, and what other screens read of the
  settings: `useGradeOf()` answers a grade in the person's scale, `useGradeScale()` the scale. Both are kept per open
  database (`watchOnce`), so a page has them in its first render. The screen is its route,
  `(tabs)/profile/settings.tsx`: it reads the account's `user_settings` row and queues a choice as
  `users.updateSettings`, which only the native app's queue list (`nativeQueueable`) holds.
- `src/ui/group.ts`: the ground, corners and lines of a rounded group, for a long list that the system's own grouped list
  cannot draw. A short one is an Expo UI list.
- `src/map/place/list/`: a list that can get long is a FlashList, which builds only the rows in reach. `AscentList` is still
  a FlatList: the profile's grows only with "Show more", and its rows move without code of their own. A FlashList hands the
  component of a row to another one, so a row with a photo or a fade is keyed by its item (`PlaceCell`), and what a row
  shows of its neighbours is part of its item (`cellsOf`). Before its rows change it needs
  `prepareForLayoutAnimationRender`, or it scrolls to keep the visible ones in place. A list with a small limit, like the
  50 results of the search, is no FlashList: it builds its rows a few at a time with `useBuildSteps`. ESLint refuses a
  new `FlatList` or `SectionList`, and a `LinkCard` of more than 20 rows warns in development. Nothing catches a `.map()`
  of your own.
- `src/ui/motion/`: the spring that new motion uses, without bounce. With reduced motion it jumps. Colors may use a
  Reanimated transition instead, with duration 0 under reduced motion. So does the place of a row in a FlashList
  (`useSlide`), with the curve of that spring: an animated style would be a frame late. Only the logo on the welcome page passes
  its target: when it lands (`land` in `welcome/timeline.ts`) and when it returns from a pull (`returned` in
  `welcome/rock/pull.ts`), which also moves with reduced motion, but then without passing it. The press under
  the finger springs back past its size too, by less than one can see.
  `step/`: content that slides and fades to a sibling's (`useStep` and `Stepped`), with the bars outside of it.
  With reduced motion it still fades, without travel.
- `src/ui/search/`: `NameSearch`, the search of a page of people: Apple's in the title bar, `PillField` above the list on
  Android. `PillField` alone is also the map's search there.
- `src/ui/sheet/`: `DetailsSheet`, details that never cover what they belong to: a sheet with four heights that
  moves and scales what stands above it, or a panel beside it where the window is wide or low (`layout.ts`). It has no header: the page's holds the title. The
  system's sheets report no position while dragged, on iOS only their height, so it is a view; its rules are `heights.ts`. Nearly solid, so an enlarged
  photo shows through, and not glass: over a black page glass turns grey under dark text.
- `src/topo/`: a topo's photo with its route lines. `data/topoQuery.ts` reads a block's topos and the one that
  stands for a block or a route in its row (`RowTopo`), `drawing/draw.ts`
  turns the shared path model into what `TopoDrawing` paints with `react-native-svg`, and `drawing/hit.ts` finds the
  line a tap means by distance: the drawing takes no touch, since the zoom's gestures sit on the same view.
  `viewer/view.ts` holds what the page shows and marks; the components only draw it.
  `picture/TopoPicture.tsx` is the still topo on a page, which leads to the viewer; without `onOpen` it is a plain
  picture for a row.
  `picture/thumbnail/TopoThumbnail.tsx` is the one at the start of a `LinkRow`: the same drawing, larger than its tile and moved so that
  the route's line shows (`cut.ts`).
  `picture/usePhotoLoad.ts` remembers for both which photos were there, so that one drawn again does not fade in again.
- The worklets plugin turns a `function` with `'worklet'` into a `const`, which is not hoisted, and the lint's
  sorting moves a private helper below the exported function that calls it. The app then stops when the module
  loads, and no Node test sees it. A module's worklets do not call each other, or they are `const` arrows in order
  (`media/viewer/page/zoom.ts`).
- Inside a hook the React Compiler lifts a callback, such as a `forEach` body, out of the gesture's worklet, and the
  touch then crashes ("Tried to synchronously call a Remote Function"). Use a loop, or a module-level worklet.

Import the shared library as `@grnyte/shared/<path>`, never through its `#` aliases.

## Copy and language

- Copy is `m.some_key()` from `src/paraglide/messages`, never the catalogue's JSON. `paraglide.mjs` compiles that
  folder (ignored) whenever Metro, Vitest or `npm run check` starts. After a catalogue edit beside a running Metro,
  `npm run generate:paraglide -w @grnyte/native`.
- The language is the system's for the app: the first one grnyte ships, else English. `getLocale()` from
  `src/paraglide/runtime` answers it; pass it to the shared formatters.
- It can change while the app runs. The React Compiler keeps a message for as long as its component is mounted, so
  whatever shows text is keyed by the language, close to the root: `Stack`, the notices and each signed-out page
  (the screen inside its route, never the signed-out layout, which holds the flow's state).
  Key the text, not a component that holds state or opens the database. A constant holds
  `m.key`, not `m.key()`; ESLint refuses the call where it would run at load.
- A new message that needs another `Intl` API than the shared formatters use has to be tried on a device. Hermes has
  `Collator`, `DateTimeFormat` and `NumberFormat` (no compact notation on iOS); `src/i18n/intl.ts` adds four more.

## Commands

From the repo root:

- `npm run test:run -w @grnyte/native`: vitest in Node. The start runs on `@powersync/node` with the real
  auth client over a fake `fetch`; a hand-written auth fake kept a session the real client drops.
- `npm run check -w @grnyte/native`: `tsc --noEmit`.
- From `apps/native`, `npx expo export --platform ios` (and `android`) bundles without a native build: the
  quick check that every import resolves through Metro.
- `npx expo prebuild`, then `npx expo run:ios --configuration Release` or `npx expo run:android`. `ios/` and
  `android/` are generated and ignored.

- `APP_VARIANT=production` builds `rocks.grnyte` ("grnyte"); unset, a build is the development app
  `rocks.grnyte.dev` ("grnyte dev"), which is never distributed. `app.config.ts` refuses production against
  anything but the prod origin, and the development app against it. `APP_VERSION_TAG` (`app-v1.2.3`) and
  `APP_BUILD_NUMBER` set the version numbers; prebuild again after changing any of the three.

On a pull request, the `app` job of `ci.yml` lints and tests this package, and `app-android.yml` prebuilds and
builds the Android debug app when `app.config.ts`, a file under `assets/` or `plugins/`, or a dependency changes. A local config
plugin goes into `apps/native/plugins/`, or that build does not see it. iOS builds on no pull request.

There is no component test runner: logic is tested in Node, and components and screens are checked in
Storybook on the simulator and on devices.

## UI

- **Guidelines first.** Before building or changing UI, open the pages on it in Apple's Human Interface Guidelines
  and in Material 3 (`m3.material.io`, never Material 1 or 2), pictures included. For a Material component that is its
  overview, specs and guidelines: the overview says when its look changed, and Compose can still default to the old
  one. Search summaries do not count. Use a browser: a plain fetch of Material's site returns only the title. The first sketch or plan the user sees has a table
  of the pages opened, as links, and every point where the design differs from them. No table: the design is not ready
  to build. This rule stands only here; other docs point to it.
- **Native first.** Before building a control, look for it in this order: Expo Router's native navigation
  (stacks, tabs, sheets), `@expo/ui` universal components, `@expo/ui` SwiftUI or Jetpack Compose components,
  React Native core, and only then something custom. The `expo-ui`, `expo-native-ui`, `expo-router`,
  `expo-design-system` and `expo-animation` skills come before any new design. A custom control names in its
  hand-back the native one that did not fit.
- **Forms** follow the user's decisions, and an exception needs their approval first:
  - The action follows each system: iOS greys it out until the required fields are filled, Android never disables it
    and each empty field says it is required.
  - Optional fields say "Optional", in every form of both apps: small and muted as the field's last line, below its
    text or its label. An error takes its place. The right edge is for one thing only, the field's own control, its
    value or the error icon. An optional line of text has a cross there while it is typed in, in place of the error
    icon. A field without a mark is required.
  - What is optional can be emptied in one press. A page of a form has "Clear" as a word right before the checkmark
    (`StepBar`'s `onClear`, `null` while there is nothing to clear), only while it holds something, and asks nothing: leaving without the checkmark brings the
    value back. An empty version in a conflict reads "None".
  - A grade, a rating, a number with a `step` and an optional date show only their value, or "Add" while empty, and are
    set in the sheet of `SheetField` (`fields/tapped/sheet/`), which has their "Clear" while an optional one has a value.
    A grade and a number stand between minus and plus (`StepValue`).
  - A field keeps its place and its height whatever its value: in the sheet a grade's chip is as wide as the empty one, a
    rating keeps room for its longest hint. In large text, where there is no room to spare, both give way.
  - Every field stands in a `FieldGroup`, up to three related ones joined and one alone in its own. A field with a conflict stands alone with its `ConflictField`. An error keeps the group's shape and only makes its field taller.
  - A failure no field is to blame for is a small dialog. What a field can fix shows at the field, all at once, and the
    form scrolls to the first failing field, which takes the focus if it is typed in. A screen reader reads out any other.
    On an iPhone in landscape the error stands beside the label, clear of the keyboard.
  - The title stands in the top bar, and a line about the form above the fields. An action that saves is
    a checkmark there on both platforms, and a screen reader reads its word. Android's bar has room for about 20 characters
    beside it on a phone 360 dp wide, and fewer beside a word. In large text or a narrow window the
    title moves above the fields (`useTitleBelow` in `forms/actions/bar.ts`, on a page with "Clear" earlier); a longer title or an action with a word needs that rule checked on a device again.
- **A grade is always its badge** (`GradeTag`, or `GradeChip` in a field), never plain text beside a name. What is read
  out says it in words, and so do a system menu that takes nothing but text and the profile's hardest grade, which has a
  card of its own. The map filter's range (#1592) still has to follow. A route without a grade has the grey badge with a
  dash, read out as "No grade" (`gradeWords`): ask `useGradeOf()` for every route, it waits until the grades have
  arrived. A climber's own opinion has no badge without a grade.
- **Compare with the PWA.** Before building a native screen, and again before hand-over, read its PWA
  counterpart and list every difference in behaviour, texts, states, field order and styling as fixed, on
  purpose or open.
- **Story first.** A reusable component gets `<Name>.stories.tsx` beside it, one story per state, before a
  screen uses it. `src/stories.test.ts` fails for a component without one. `src/app/` and `src/temp/` are exempt,
  and so is a part that only modules of its own folder import, once a story there shows it or its parent.
- **Storybook** runs inside the app. `npm run storybook -w @grnyte/native` starts Metro with
  `EXPO_PUBLIC_STORYBOOK_ENABLED=true`, and a debug build then opens the story browser in place of the app; it
  still needs `.env`. Without the flag Metro swaps every Storybook module for an empty one. `npm run check`
  writes `.rnstorybook/storybook.requires.ts` (ignored) before it typechecks.
- **Verify with `/grnyte-verify-native`** before handing back a new or changed screen or component: both
  themes, English and German, portrait and landscape, phone, tablet and foldable, text sizes and accessibility.
  The screen-reader pass is the agent's: it may switch TalkBack on for it on the owner's phone and switches it off
  again afterwards.
- **React Compiler is on** (`experiments.reactCompiler`). Write no `useMemo`, `useCallback` or `memo` without a
  measurement that asks for it. The `react-hooks` lint preset reports code the compiler has to skip. The
  `'use no memo'` directive opts one function out and needs a comment saying why.

## Facts that cost time once

- On Android, Expo UI 58.2 `background` and `graphicsLayer` do not animate, whatever their `animationSpec`: each value arrives
  wrapped (`Dynamic`), so `ModifierRegistry.kt` never sees the animation. `GradeChip.android.tsx` and `TileGround.android.tsx`
  let a React Native view blend the color. Such a view inside a Compose button needs the button's label and `box-none`, or TalkBack's
  resting finger does not find the button. A color change counts as animated only once a recording shows it between two colors.
- The default Metro config bundles the shared library, its `#` imports included. `metro.config.js`
  only wraps that default for Storybook; add to it only for a resolution the default cannot do.
- PowerSync on React Native needs `@azure/core-asynciterator-polyfill` imported first (`src/polyfills.ts`,
  the layout's first import) and the Babel plugin in `babel.config.js`. fallow cannot see the plugin, so it is in `ignoreDependencies`.
- One copy each of `react`, `react-dom`, `react-native`, `@powersync/common` and `@tanstack/db` across the
  workspaces: the root `overrides` and the exact versions here hold that. After changing a dependency, run
  `npm ls <name>`; if a second copy appears, restore the committed lockfile and install once.
- Storybook needs one copy of `@storybook/react-native-theming`, so it is a dev dependency of its own. With a copy
  under each Storybook package every story stops with "Cannot read property 'size' of undefined".
- On Android a `SafeAreaProvider` ignores `pointerEvents` and takes every touch. Put the content inside it, never the
  provider over the content (`src/ui/pill/PillHost.tsx`).
- `@powersync/node` is pinned to the last release on the same `@powersync/common` as the React Native SDK.
- Native module versions come from `node_modules/expo/bundledNativeModules.json`. `npx expo install` can fail
  where the npm config refuses releases younger than a few days; then install those versions by hand. For the
  same reason `expo` and `expo-router` may sit one patch behind what `expo-doctor` asks for.
- The auth client drops its stored session when a token renewal fails with anything it does not retry, a rate
  limit included. `src/auth/authFetch.ts` turns those answers into a 503, so `SIGNED_OUT` means a real end and
  may clear the device. Its subscriber starts the wipe without awaiting it: the client awaits its subscribers.
- A native build inside an agent sandbox: Gradle needs the sandbox's proxy passed as `-Dhttps.proxyHost` and
  friends until its dependencies are cached, then `--offline` works. `xcodebuild` must run outside the sandbox,
  because the Swift package manager starts a sandbox of its own. `pod install` works there with
  `RCT_SKIP_CACHES=1` and `CP_HOME_DIR` and `CP_CACHE_DIR` pointed at a writable cache folder.
- iOS writes every answer the app fetches to its web cache file, a sign-in's included, unless the answer says
  `no-store`. `noWebCache` in `app.config.ts` empties that cache at launch and switches it off (a native change).
  Android has no web cache at all: the HTTP client of `modules/connections` leaves it out, or photos would outlive a sign-out in it.
- Android puts new requests on connections from before a network change, where they wait up to half a minute, and the
  sync's `connected` stays true on them. So every change of the network state closes them (`modules/connections`, loopback
  left out: Metro over `adb reverse`) and opens a new sync stream. For "is the app offline", ask `isOffline` (`src/sync/read/offline.ts`), never `connected` alone.
- `pod install` downloads the crypto module's OpenSSL from its GitHub release, checksum pinned in its podspec.
- A text field is uncontrolled (`defaultValue`), and its return key submits the field's own text: under a slow JS
  thread a controlled field drops typed characters, and state misses the last keys before return. React Native's
  `TextInput` writes `defaultValue` again when its color or text size changes: pass the current text then. Android does
  it before the app renders, so there pass the current text always.
- Hermes has no `crypto.randomUUID`, which the collections call when they load, and no `toSorted`. The first
  comes from `src/polyfills.ts`; for the second write `[...list].sort()`. Node tests pass either way, so only
  a device shows such a gap.
- The file module writes only under the documents and cache folders: a path anywhere else fails with
  "Missing 'WRITE' permission".
- A watched query still holds its older answer at the moment a stream reports synced. Read once with
  `getOptional` after `hasSynced` where the answer decides something (the missing-profile sign-out).
  A page that says why something is missing reads through `useRead` (`src/sync/read/`), which reads again then.
- An Android Release build refuses plain HTTP, on purpose. Against a local stack use a debug build with the
  bundle built in (`debuggableVariants = []` in the generated `android/app/build.gradle`), and `adb reverse`
  each port.
- Only a Release build on Android is shrunk (R8), so only it shows a class or constructor that a library reaches by
  reflection and R8 removed: the app then crashes when it gets there, often at launch. After adding a native module
  or raising its version, build one, start it and use what the module does. A missing keep rule goes into
  `extraProguardRules` in `app.config.ts`.
- A debug build still loads its JavaScript from Metro when the phone's port 8081 reaches one, whoever started it,
  and only otherwise from its built-in bundle. Map 8081 to your own Metro (`adb reverse tcp:8081 tcp:<port>`) or
  remove the mapping. A JavaScript-only change then needs no new build: restart Metro and the app.
- React Native draws edge to edge on Android, so the window does not shrink for the keyboard: `FormBody` pads itself by
  the keyboard's height there. `KeyboardAvoidingView` misses a keyboard that is already open when the page appears. On
  iOS the SwiftUI form keeps the focused field visible itself, and the view only lifts what a page pins to the bottom.
- Expo UI cannot scroll a SwiftUI `Form` (`scrollPosition` does nothing on it), and SwiftUI drops rows far out of view,
  which then take no focus. `modules/scroll-to-row` adds `ScrollViewReader` as a modifier for it. A new kind of row
  needs `id(name)` on its outermost view, on the button where it is one, and on Android `useRow(name)` as the ref of its
  outermost view (`forms/fields/check/rows.android.ts`). A modifier that comes and goes on a SwiftUI field makes it a new
  field, which closes the keyboard: keep it in the list and change its value.
- A field that keeps the focus behind a sheet or a dialog pulls its form back to itself, on Android while it opens, on
  iOS when it closes, there behind a page of the form too. `Keyboard.dismiss()` before opening takes the focus, also from Expo UI's fields.
  `useSheet`, `Sheet`, `confirm` and `useOpenStep` do it; a sheet that is a route does not.
- A scroll view under a native iOS bar needs `scrollToOverflowEnabled`: React Native clamps the scroll to a focused
  field without counting the bar, and the field's label ends up behind it.
- TalkBack reads a filled text field's text in place of its `accessibilityLabel`. Tie the visible label to the
  input as well: `nativeID` on the label, `accessibilityLabelledBy` on the input.
- Every text field has a visible label above it and a placeholder in the muted colour: an example value where
  one helps (`you@example.com`, `12345678`), else a short prompt ("Your password"). The placeholder never carries
  a rule or the only name of the field, because it is gone once someone types; a rule goes in the hint below.
- A build reads `.env` when it bundles. With the values in the environment instead, set `EXPO_NO_DOTENV=1`.
- A worktree has no `.env` and needs none: an agent shell already holds the names in `.env.example`. Start
  Metro and builds with `EXPO_NO_DOTENV=1`, and never ask for the file to be copied.
- Without the Expo CLI's install step: `./gradlew app:assembleRelease` in `android/`, or `xcodebuild
-workspace <name>.xcworkspace -scheme <name> -configuration Release -sdk iphonesimulator` in `ios/`, then
  `adb install` or `xcrun simctl install`.
- A background task is defined when `src/sync/native.ts` loads, not in a component: Android runs it with no
  React tree, so `index.ts` loads that module before the router (whose entry loads routes only to render) and the
  task reads the account from the session store itself. `app.start` answers the database already
  open when the layout got there first.
- Push (`src/push/`) is per installation: the ask card brings up the system's prompt, and a granted permission
  registers the device token on every stored session. A sign-out keeps the token as a pending unregister until
  the server took it, and no registration overtakes one. Android gets a token only in a build whose
  `GOOGLE_SERVICES_JSON` names Firebase's file; without it the card says push is unavailable.
- Notifications raised by the app need the same permission. `EXPO_PUBLIC_REMINDER_SECONDS` at build time shortens the one-day reminder for a device check.
- The database files live in a folder of their own (`src/sync/native.ts`), so clearing the device deletes what
  is in it. Android's `allowBackup` is off for the same reason, and on iOS `modules/backup`, a local Expo module,
  keeps the folder out of backups: each open marks it again.
- Android restarts the activity, and React with it, for a change its manifest does not list. `app.config.ts` adds
  display density and text size to Expo's list; prebuild again after touching it.
- So views outlive a new display density, and some keep the pixels of the old one. Texts, header bars and pages below the open
  one stay wrong until a restart: only library patches would fix them, and the change is too rare for that (#1808). A
  dashed border with round corners turns solid and needs the density as `key` (`DrawRow`).
- MapLibre takes the app's User-Agent as a plain header (`TransformRequestManager.addHeader`): on iOS it
  replaces the system's whole string, so no config plugin is needed.
- The tile server answers with an `Expires` in the past beside a valid `Cache-Control: max-age`, and MapLibre on
  iOS stores the `Expires`. A tile seen before is therefore drawn from the cache but asked for again with its
  `ETag` on the next start, and answered 304. The app cannot change that from JavaScript.
- Region layers (`src/map/layers/`) sit in the map's style, because MapLibre's `RasterSource` takes no `bounds`. A
  switch goes through a `Layer` with the id of the style's own, which MapLibre takes over: a changed style loads
  again as a whole. Mount those afresh per loaded style: on Android a `Layer` outside a source stays with the old one.
  Their ids count places, since an address can hold an access key and ids reach the log.
- Android gives TalkBack no link when a `Text` holds nothing but one: put the role and `onPress` on a `Pressable`
  around it (`CreditsSheet`).
- A raster source without `minzoom` asks for every wider tile up to zoom 0 once a tile fails.
- Map markers (`src/map/markers/`) are images Skia draws and MapLibre places. What cost time:
  - `GeoJSONSource` clones its children, so `false` or `null` among them throws. Spread a conditional layer in, and
    split a long list into functions that return arrays of `Layer`s, never into components.
  - MapLibre's `Map` ignores `onLayout`; `BaseMap`'s own outer view reports the size.
  - An image is a 1x1 placeholder until it has loaded, and one that arrives after its tile was laid out never
    shows. `MarkerLayers.tsx` changes `symbol-spacing` after each group of images, which only lays the tiles out again.
  - A style change (the appearance, another region layer) drops every image and layer. Pass what is drawn over the
    base map as `BaseMap`'s `drawn`, which mounts it afresh once the new style has loaded.
  - A name above or below its point by `text-radial-offset` sits 7/24 em nearer than asked (`LEAD`).
  - `text-radial-offset` is laid out once per whole zoom, while an outline doubles before the next. A name past its outline
    therefore hangs from a point on that outline (`hangOf`), as a feature of its own per zoom. `symbol-sort-key` orders
    within one layer only, so hung names and the others share theirs (`belowFilter`).
  - An unseen icon that keeps names off a marker needs no `icon-padding`, or it also hides the marker's own name.
    Android needs it as `['literal', [0]]` and stops on a bare `0`; iOS needs the `0` and stops on the list
    (`noPadding`). A layer value checked on one platform is not checked on the other.
  - The React Compiler does not hold a value built in the component from a helper call with an object argument:
    the layout of a large region ran on every render until `useMemo` held it. Read the compiled module
    (`<Metro>/apps/native/src/<file>.bundle?platform=ios&dev=true&transform.reactCompiler=true`) before trusting it.
  - Storybook's Metro needs the same `EXPO_PUBLIC_*` addresses as the app's.
  - A route cannot take a position from a link with commas in it; `EXPO_PUBLIC_MAP_AT=<long>,<lat>,<zoom>` on
    Metro starts the map there.
- The map's camera, search and filter (`src/map/camera/`, `src/map/explore/`). What cost time:
  - The map moves only through `createCamera` of the shared package. `camera/view.ts` keeps the last view beside it,
    because MapLibre answers through promises, and `setStop` settles when a move starts, not when it ends.
  - `useQuery` cannot be switched off (a read not needed runs a statement without rows) and hands out the rows of the
    query before with `fetchReason: 'settings-changed'`: never join those with a new filter.
  - The applied filter is set at once, for its button and its sheet, and the map draws a deferred copy of it. A region takes
    seconds to redraw on Android: `loadingOffer` keeps the pill up until `MarkerMap`'s `onDrawn` names the places asked for.
  - The search row is one `Stack.Screen options`: `Stack.SearchBar` and `Stack.Toolbar` each show the header again,
    whatever `headerShown` says.
  - The search of a sheet's page is in its `Stack.Screen options` from the first render: iOS leaves out one that comes later.
  - A drag inside a sheet needs a `react-native-gesture-handler` pan that starts at once (`GradeThumb`): the sheet takes
    React Native's own touches as soon as the finger slants. On Android the `GestureHandlerRootView` goes around the
    `ScrollView`, and what is dragged inside an `RNHostView` is `focusable`, or it gets no touch.
  - A Compose list does not scroll in Android's sheet: a sheet's page is a `SheetForm`.
  - A slot of a Compose field (`TrailingIcon`) that is added later never shows: keep it, and change what is inside.
  - iOS back buttons show the symbol alone, as Apple's guidelines say: a new `Stack` whose pages go back takes `backBar`, or
    `headerBackButtonDisplayMode: 'minimal'` if each of them has a `FormBar`, which brings Android's button.
  - A half-high sheet is glass on iOS, which the router's own page background covers: `SHEET_LOOK` takes that away.
    Midway to full height the system turns it solid without a word. `onLayout` of its page tells each height of a pull, and
    `turnsSolid` from where on it is solid.
  - `@expo/ui`'s shared `Picker` hides its value from VoiceOver: `PickerRow` is SwiftUI's own on iOS, and a row
    with a menu on Android.
  - A screen reader finds what lies on top, touchable or not: a view over the whole map took the place of the row's buttons.
- `patches/` holds changes to packages, applied by this package's `postinstall`. Not the root's: Vercel installs from
  `apps/web`, which runs the root's scripts without its dev dependencies. A patched iOS library is listed in
  `expo.autolinking.ios.buildFromSource`, or Expo may link its prebuilt copy, which has no patch.
- Time the map without React's development mode: Android's dev menu, Settings, "JS Dev Mode" off, then `adb logcat -s
ReactNativeJS`. With it on, clearing a search took twice as long.
- Metro started with `CI=1` does not watch files: after an edit it serves the old bundle until it is restarted.
- A debug build looks for Metro on port 8081. Another port on the iOS Simulator: `xcrun simctl spawn <UDID>
defaults write rocks.grnyte.dev RCT_jsLocation localhost:<port>`, then start the app again.
- `expo-updates` runs in Release builds only, starts itself in native code and is imported nowhere. It asks
  `/api/updates` on every start; nothing is published yet. `scripts/updates-key.mjs` makes the signing key, the
  certificate in `certs/` and the signed answer in `apps/web`. They belong together, and a test holds them to it.
  A new key needs a new `keyid` in `app.config.ts` and the script, and the endpoint keeps the old answer for the
  builds that ask for the old one in `expo-expect-signature`.
- The runtime version is a fingerprint of the native code, the app config and `package.json`'s `scripts`. Version
  and build number are not in it, nor are the edits `app.config.ts` makes to native files, and the certificate counts
  only by its path and `keyid`. An update whose JavaScript needs a changed edit must not go to older builds.
- `expo start` rewrites `tsconfig.json`'s `include`; restore the file before committing.
