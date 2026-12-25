# Tasks

Paths are under `apps/native/` unless they start with another folder. (new), (edit) and (move) mark each file.

## 1. Prove the drawing

- [x] 1.1 A throwaway story on the iPhone simulator: a `Canvas` that fills the window, drawn by a runtime shader whose
      uniforms are a derived value of a `useFrameCallback` clock, over a view in the theme's background, and a second
      `Canvas` with the logo's six shapes whose colours are derived values. Verify: both move at the display's rate,
      the background shows where the shader returns nothing, and a screen recording stepped frame by frame says how
      many frames after the views each canvas first draws. Write the result under this task and delete the story. If
      a canvas cannot be driven this way, correct the design first.
  - Result, from two recordings of a debug build that were read frame by frame. The story is deleted. The design
    stands as it is.
  - Both canvases draw a new picture on every refresh of the display: 60 a second in each of three runs of 3 to 5 s.
    Two refreshes were missed in those 14 s, while the computer was busy with other work. In a second session the
    story's own count named no frame longer than 16.7 ms over 22 s.
  - Both canvases show in the same recorded frame as a plain view that is mounted with them, and leave in the same
    frame. That holds for a mount inside the running app. The app's first frame after its start was not measured.
  - Where the shader returns nothing, the view below shows with its own colour, at both points sampled in every
    frame.
  - A view moved by `useAnimatedStyle` and a mark the shader draws from the same clock stand at the same place in
    712 of 737 refreshes. In the other 25 the canvas is one frame behind.
  - A mark the shader draws from `useScrollOffset` stays on the scroll view's own content while the page is
    dragged, let go and bounces back: in every refresh with a scroll step of 3 px or more the two are less than a
    quarter of that step apart, and at rest they are on the same pixel.
  - Not covered: a real phone, Android, a display at 120 Hz and a Release build. Tasks 6.1 to 6.3 cover the first
    three for the page itself.

## 2. Shapes and colours

- [x] 2.1 `src/theme/brandArt.ts` (new): the logo's six fills and, per appearance, the rings' two colours and the
      colour of the wave's bright lines. Verify: the type check; 2.2 pins the fills.
- [x] 2.2 `src/logo/faces.ts` (new): the tile and the five faces as path strings in the logo's box of 512. Test first
      (`faces.test.ts`): paths and fills equal those of `apps/web/static/logo.svg`. Seen red with one number of a path
      changed.

## 3. Time and place

- [x] 3.1 `src/logo/light.ts` (new): each face's light at a time. Test first: no face is lit before 0.44 s, each
      peaks at 2.2 in its turn, and all are back at 1 by 1.7 s. Seen red with the first pulse moved.
- [x] 3.2 `src/auth/screens/welcome/timeline.ts` (new): `SETTLED`, `start`, `land`, `OVERSHOOT`, `WAVE`, `front`,
      `wake`, `sunk` and `rise`. Test first: `start` is 0 where the page opens the app and shows no notice, and
      `SETTLED` in the three other cases (seen red with the notice left out); `land` is 0 at 0 s and for a negative
      time, passes 1 once by less than a tenth and stays within a hundredth from 0.95 s; `OVERSHOOT` is how far it
      passes 1; `land` is at 1 at `WAVE`; `front` is 0 until `WAVE`, never falls, and has reached its end 1.2 s later;
      `wake` is 0 before and after the wave; `sunk` never falls, and from 3 s it grows at the calm pace; `rise` starts
      at 0, ends at 1 and never passes it; at `SETTLED` the wave has passed, both texts have risen and the light of
      3.1 is 1 on every face. Seen red with the damping changed.
  - Apply note: `land` rises above 1 a second time, at 1.25 s and by less than a thousandth. Assert the height of
    the first peak and the band from 0.95 s, not a count of crossings.
  - Apply note: at 3 s `sunk` still grows about 2 % faster than the calm pace. Allow 3 %.
  - Apply note: the expected numbers are those of design decision 2, as literals: at its place first at 0.326 s,
    9.5 % past it at 0.46 s, within 1 % from 0.74 s. Never the formula again.
- [x] 3.3 `src/auth/screens/welcome/place.ts` (new): `logoSize` and `landFrom` of design decision 6. Test first, with
      literal layouts: on a phone upright, a small phone and a tablet the landing starts in the window's middle; on a
      phone on its side it starts higher and keeps the page's gap to the block; at the largest text the top of its
      overshoot stays inside the safe area; and it never starts above the resting place. The logo is 76 dp where the
      height is compact and 132 dp elsewhere. Seen red with the start left in the middle, and with the bound of the
      overshoot removed.
  - Apply note: each layout and each expected number is worked by hand from the sizes of the parts as measured for
    design decision 6 and from the page's gaps, before `place.ts` exists. None is pasted from its output.
  - Apply note: the sizes measured on today's page. iPhone, window 402 by 874 pt, safe area 62 above and 34 below,
    default text: name 40.7 high, tagline 19.3, each button 50.3, terms line 38.3. At the first accessibility size:
    name 72.7, tagline 68.3, buttons 63.7 and 97.7, terms line 68. At the largest text: name 114.7, tagline 204.7,
    buttons 155.3 and 217.3, terms line 271.7. Android phone, window 392.7 by 850.9 dp, 49.5 above and 24 below,
    default text: name 45.8, tagline 21.5, each button 48, terms line 38.5. The page's gaps: 14 inside the group, 16
    between the group, the buttons and the terms line, 16 between the two buttons and 8 on Android, 24 around the
    content. A window that was not measured is read from today's page with the simulator's `inspect` first.
  - Result: read on the iPhone simulator on its side. The terms line is one line at the content's full width of 440,
    so the block is 152 high there, and on a tablet, and the page has a point to spare. The two layouts are corrected
    for it. A small phone and a tablet were not read: a new simulator needs the owner's yes in the simulator panel.
    Their windows and insets are assumed, and 6.1 compares them with the page.
- [x] 3.4 `src/auth/screens/welcome/useClock.ts` (new): the clock of design decision 1 and the function that begins
      it. Verify: the type check; driven in 5.2 and 5.3, and task 6.2 reads the logo's first frame.
  - Apply note: `useFrameCallback` reads its `autostart` argument only when it mounts. Start and stop the clock with
    the `setActive` it returns, in an effect on the three conditions of design decision 1: the clock has begun,
    `inFront` is true and reduced motion is off.

## 4. Drawing

- [x] 4.1 `package.json` (edit): `canvaskit-wasm` as a dev dependency, at the version `@shopify/react-native-skia`
      depends on. The root `package-lock.json` follows. Verify: the lock file changes in that one entry, and
      `npm run lint:unused` passes once 4.2 imports it.
- [x] 4.2 `src/auth/screens/welcome/rings.ts` (new): the shader's source and `ringUniforms`. Tests first
      (`rings.test.ts`), each seen red: the shader compiles (red: a misspelt uniform); `ringUniforms` gives exactly
      the uniforms the shader declares (red: one left out); until `WAVE` every pixel is transparent, and during the
      wave every pixel beyond the front is (red: the front's edge removed); the bright lines change the picture only
      in the band behind the front (red: the band's inner edge removed); at or below the fade's end every pixel is
      transparent (red: the fade removed); two pictures whose rings are one ring distance apart differ, and
      `ringUniforms` gives the same count for times that are five ring distances apart (red: the heavy ring drawn as
      the others); over the five layouts of design decision 9, both appearances and both platforms' grounds, from the
      moment the tagline has risen, the name's zone keeps 3 to 1 and the tagline's 4.5 to 1 (red: the fade begun at
      the logo's lower edge).
  - Apply note: `src/theme/roles.test.ts` and `packages/shared/src/map/markers/look.test.ts` each hold the WCAG
    `contrast` and `luminance`. Share the native pair with this test instead of writing a third, which
    `lint:duplication` would name.
  - Apply note: one test, then the code that turns it green, then the next. The first, the shader compiles, is the
    build's first cycle, before group 2: it proves `canvaskit-wasm` under vitest, on which the other drawing tests
    stand.
  - Apply note: for the heavy ring, compare pictures where they can be compared: two pictures five ring distances
    apart are the same within a small tolerance. The count of `ringUniforms` is the fallback.
  - Result: 28 tests. Drawing in Node takes 2 µs a pixel, so a picture holds every third pixel of the window in both
    directions. Measured over the five layouts at thirteen moments from 1.35 s to 67 s: the name keeps at least 4.2
    to 1 and the tagline 6.5 to 1 (both on Material's dark surface).
  - Apply note, from the review: the ground's unit is the one of design decision 4 times the logo's side over 132, so
    it is smaller by as much as the logo is where the window is low. The two waves move the hill's top by up to 0.13
    units, which is 57 dp at a unit of 440: past the edge of the 76 dp logo, 38 dp from its middle. Test first, on
    the drawn shader over seven minutes: the middle of the innermost ring stays under the logo, upright and on a
    phone on its side. Seen red with the unit left at 440.
  - Result, after the review: 29 tests. The middle of the innermost ring stood up to 57 dp from the logo's middle on
    a phone on its side, beside the logo in 22 of 82 moments, and stands within 34 dp with the scaled unit. Upright
    it is within 53 dp of 66, on a tablet within 58 of 66. The contrast, the fade and the wave's reach hold on the
    scaled ground.
- [x] 4.3 `src/logo/Logo.stories.tsx` (new) first: at 0 s, a face at its peak, at rest, at 132 and at 76 dp. Then
      `src/logo/Logo.tsx` (new). Verify on the simulator in both appearances: the shapes match the app's icon.
  - Apply note: the picture carries `accessibilityIgnoresInvertColors` today. The logo's view keeps it, so that the
    system's Smart Invert leaves the logo's colours alone. The backdrop does not: its lines belong to the ground.
  - Result: seen in the story viewer on the iPhone simulator, light and dark: at 0 s, with the first face at its
    peak, at rest, and at 76 dp. The rock is the one of the app's icon on the home screen. The development build's
    icon has an orange tile, the logo the brand's violet one. The stories' ids start with `logo--`: the title leaves
    out a file name that equals its folder's.
- [x] 4.4 `src/auth/screens/welcome/Backdrop.tsx` (new): the canvas of design decision 4. Verify: the type check;
      shown through the stories of 5.2.
  - Result: the type check passes. The rings show in the page's stories and in the real route, in both appearances.
  - Apply note, from the review: on a device `Skia.RuntimeEffect.Make` throws where the shader does not compile.
    Only the library's web build returns null, although the type names null for both. `Backdrop` catches the error,
    logs it and draws nothing, which is the plain ground of design decision 4.
  - Result, after the review, on the iPhone simulator with the shader's source broken on purpose: without the catch
    the welcome route does not load and the app shows the library's error. With it the page stands on its plain
    ground with the logo, the texts and the buttons, and the bundler's log holds `[welcome] rings not compiled`.

## 5. The page

- [x] 5.1 `src/auth/screens/WelcomeScreen.tsx` and its stories (move) to `src/auth/screens/welcome/`;
      `src/app/signed-out/index.tsx` (edit) imports the page from there. Verify: the type check and
      `src/stories.test.ts` pass, and the diff shows renames.
  - Result: both pass, and `git status` lists the two files as renames.
- [x] 5.2 `src/auth/screens/welcome/WelcomeScreen.stories.tsx` (edit) first: `Welcome` and `SessionEnded` at rest with
      a running clock, `Entrance` from 0, and still pictures at 0 s, at 0.6 s with the wave on its way, and at 0.9 s
      with the name half risen. Then `WelcomeScreen.tsx` (edit): the clock and the function that begins it as props;
      the read of design decision 6 once both buttons have a height, into a shared value of the page; the page's time,
      which is negative until then; `Backdrop` behind the scroll view, which becomes Reanimated's so that its offset
      reaches the rings; `Logo` at the size of `logoSize`, in a view that lands and is transparent at a negative time;
      the name and the tagline in their accessible views; and the tagline in the primary colour. The import of the
      icon's picture goes. Verify on the simulator through the stories: the entrance, the resting page, scrolling at
      the largest text, both appearances.
  - Apply note: the page's layout stays as it is, and the upper group keeps its own centring. First the read alone,
    checked in the `Welcome` story with the picture still in place: the numbers equal the frames that the simulator's
    `inspect` gives. Then the picture, its import and React Native's `ScrollView` go, for `Logo`, the backdrop and
    Reanimated's scroll view.
  - Apply note: the box that is read is a plain view around the view that lands, never that view itself, and it is
    read relative to the scroll view's content: as the difference of the two views' `getBoundingClientRect`, or with
    `measureLayout` against the content. So neither the landing's transform nor the scroll offset is in the numbers.
  - Result, on the iPhone simulator. The read gives 645 for the block and 135 and 247.67 for the logo.
    `inspect` gives 645.1 for the first button and 393.6 for the name, which is the logo's top plus 132 and 14. In
    the story viewer, light and dark: the first moment, the wave on its way, the name half risen, the resting page
    and the page with the notice. The `Entrance` story plays the landing, the wave and the rising texts, and the
    rings run on after them. Scrolling at the largest text and the phone on its side were seen in the real route,
    where the page stands as in the app: the story viewer's own bars make the page shorter, so the landing starts
    16 dp above the block there.
- [x] 5.3 `src/auth/signedOut/RootContext.ts` (edit): `opensApp` on `SignedOutRoot`. `src/app/_layout.tsx` (edit):
      holds it, true from the start and false for good once its view is the app or the page that offers to try again.
      `src/app/signed-out/index.tsx` (edit): holds the clock of 3.4, which stands at `start` of 3.2 with the two
      values of the route's mount and begins when the page knows its layout, and passes whether the route is in front.
      Verify on the simulator: a start without a session plays the entrance; back from sign in, a sign-out, and a
      start with a session followed by a sign-out do not; a start with a session that has ended shows the resting page
      with the notice.
  - Apply note: the app starts from any stored session, and learns that it has ended only when the server refuses
    its token or a renewal. For the last check, end the session from another device and keep the app open until
    then: at the latest until the first renewal after the access token expires.
  - Apply note: no check above reaches the `endedByItself` half of the condition: a session that ends shows the app
    first, so the page rests anyway. Force it once on a start without a session, with the layout's `signedOut`
    handler taking `byItself` as true: the page rests with the notice in its first frame, and plays the entrance
    when the condition is removed. Revert both.
  - Result, on the iPhone simulator: a start without a session plays the entrance. Back from sign in the page is as
    it was left, without an entrance. A sign-out after a sign-in, and a start with a session followed by a sign-out,
    each show the page at rest, with no entrance and no notice: the screen is blank for 0.12 and 0.2 s while the
    account's database closes, the buttons then stand alone for one refresh, and the logo and the texts show in
    place, the rings a few milliseconds later. On the Android phone a start with a session followed by a sign-out
    shows the same.
  - The forced check, on a start without a session with the layout's `endedByItself` true from the start: the
    page's first frame holds the notice and the buttons, the logo and the texts show at rest one refresh later, and
    no entrance plays. With that half of `start`'s condition removed as well, the entrance plays with the notice
    showing. Both edits are reverted.
  - Not driven: a session that the server ends. See Discovered.
- [x] 5.4 `src/loading/reducedMotion.ts` (edit): its first answer is the one Reanimated read at the app's start.
      Verify on the simulator with Reduce Motion on: a recording of a start, stepped frame by frame, shows no frame of
      the entrance, the logo, the texts and the rings first show at rest, and the placeholder's story stands still as
      before.
  - Result: a recorded start with Reduce Motion on shows the buttons in the page's first frame, the logo and the
    texts at rest one refresh later, the rings within two more, and no new frame after that. Switched on while the
    page shows, five seconds of recording hold a single frame. Switched off again, the rings move. The placeholder's
    `Section` story holds one frame in six seconds with Reduce Motion on, at full opacity, and 346 frames in 5.8 s
    with it off, so the recording does see its pulse.
- [x] 5.5 `AGENTS.md` (edit): the line on `src/ui/motion/` names the landing as the one motion that passes its
      target, the folder list gains `src/logo/` and `src/auth/screens/welcome/`, and the theme's line names
      `brandArt.ts`. `.fallowrc.jsonc` at the repository's root (edit) only if `npm run lint:health` names
      `src/logo/Logo.tsx`: the page's folder is in its list already. Verify: `npm run lint:health`.
  - Apply note: add one line on worklets too. The worklets plugin turns a `function` with `'worklet'` into a `const`,
    which is not hoisted, and the lint's sorting moves a private helper below the exported function that calls it.
    The app then stops when the module loads, and no test in Node sees it. `light.ts` holds no helper for that reason.
  - Result: `npm run lint:health` passes and names none of the new files, so `.fallowrc.jsonc` stays as it is.
- [x] 5.6 `src/auth/screens/welcome/WelcomeScreen.tsx` (edit): the page shows as a whole (design decision 6). The
      column that holds the logo, the texts and the block is transparent at a negative time, and the view that lands
      loses its own transparency. `AGENTS.md` (edit): its line on this page says the same. Verify with recorded
      starts on the iPhone simulator and on the Android phone, read frame by frame: no frame shows a part of the page
      before the one that holds the logo at its start, both buttons and the terms line. A start with reduced motion
      and a change of the language in the running app show the page as a whole too, and the screen reader's tree is
      as before once the page shows.
  - Apply note: there is no component test runner, so no test is written first. The failing state is on record: the
    starts of 6.3, in which the buttons stand alone for 133 and 142 ms. The results of 5.3, 5.4, 6.1, 6.2 and 6.3
    that speak of buttons standing alone, or of a logo that shows after them, describe the page before this task.
  - Result, on the iPhone simulator without development mode: in two recorded starts the frames before the page
    show the plain ground, and the next frame holds the logo with its middle at 437 pt, the middle of the window,
    both buttons and the terms line. The landing then passes its place by 9.3 % and rests where it did before. With
    Reduce Motion on, one refresh brings the logo, the texts, the buttons, the terms line and the rings at rest, and
    the recording holds no frame after it. The tree holds the name as a heading, the tagline, the two buttons, the
    terms line and its two links.
  - Result, on the Android phone in development mode: in two recorded starts the frame before the page shows the
    plain ground, and the next one holds the logo with its middle at 1170 px, the middle of the window, both buttons
    and the terms line. With the animation scales at 0 one frame brings the page at rest with its rings, and the
    frames after it equal it. The development build's warning banner covers the terms line in that recording. A
    change of the language in the running app, there and back: the old page, the plain ground for 40 ms each time,
    then the whole page in the new language with its rings. The tree holds the same elements as before.
  - Result, recorded starts at other text sizes: on the iPhone simulator at the smallest size, the default, the first
    accessibility size and the largest, and on the Android phone at 0.85, 1.0, 1.3 and 2.0, each upright, and on
    both at the default and the largest size on its side. In each of the twelve the frame before the page shows the
    plain ground and the next one holds the page. The logo starts with its middle in the window's middle, with three
    exceptions: 32 pt above it at the iPhone's largest size upright, and on its side at the default size 49.5 pt
    above it on the iPhone and 11 dp above it on the phone, where the buttons leave less room. Where the page is
    taller than the window it scrolls, and the window's end cuts it: at the iPhone's largest size the second button
    upright and everything below the tagline on its side, and on the phone on its side the second button at the
    largest size and, at the default size, the 30 dp of room below the terms line, which then ends directly above
    the system's gesture bar. The iPhone's page on its side at the default size fits its window.
  - Result, from the review of this task on the difference alone: the code reviewer and the driving reviewer report
    no fault. Driven on the iPhone simulator: three recorded starts, a start with Reduce Motion on, a change of the
    appearance, of the text size and of the window's turn while the page shows, a press on the second button during
    the landing, and the story of an ended session, in which the notice shows in the same frame as the rest of the
    page. One note from the driven page: on a turn back to upright the logo takes its upright size a layout before
    the page does and covers part of the name for about a tenth of a second inside the system's turn, which design
    decision 6 allows as a layout in two steps.
  - Not driven: a session that the server ends, and whether TalkBack speaks the notice when the page shows. Neither
    was settled for the page before this task.

## 6. Checks

- [x] 6.1 iPhone simulator: each scenario of `specs/auth/native-welcome-page`. The page is left for sign in and for
      another app and is found as it was, with the rings in the same place. After a change of the text size while the
      page shows, nothing overlaps and the rings stand around the logo. The layouts that the tests of 3.3 and 4.2 hold
      as literals are compared with the frames that the simulator's `inspect` gives for the page in the same windows:
      a difference of more than 2 dp corrects the literal, and the test runs again.
  - Apply note: iOS ends the app when its language is changed in the Settings app. The start that follows plays the
    entrance where no session is held: that is a start, and right. The page that mounts anew in the running app is
    checked on Android in 6.3.
  - Result so far. The page's clock stood at one value for the seconds that sign in covered it, and 25 s behind
    another app added nothing to it. After a change to the largest text and back nothing overlaps, the page scrolls,
    and the rings stay around the logo while it does. The page's read against the literals: upright 645, 135 and
    247.67 for 645, 135 and 247.5; on its side 206, 399 and 25 for 205, 399 and 24.5; at the largest text 581.33,
    135 and 86 for 581.4, 135 and 86. The screen reader's tree holds the name as a heading first, then the tagline,
    the two buttons and the terms line with its links, and neither the logo nor the rings.
  - The scenarios with a session are under 5.3. In German the entrance plays as in English, the tagline stays on one
    line and the terms line takes two. With the notice the German page fits, with the notice on two lines. At the
    smallest text nothing overlaps and each button is 47 pt high.
  - A press on "I already have an account" while the logo lands opens the sign-in page. For this check the page's
    clock ran thirty times slower: the logo stood 9 pt above its place and was moving when the press came, and back
    from sign in seven seconds later it stood where it was left and went on from there. At the entrance's first
    moment, in the `AtTheStart` story, the tree holds the name as a heading first and then the tagline, before
    either has risen, and neither the logo nor the rings.
  - At the largest text a recorded start plays the entrance. The logo starts with its top at 339.5 pt, 31.5 pt above
    the window's middle, passes its place up to 62 pt, where the safe area begins, and rests at 85.9 pt. The wave
    and the rising texts follow.
  - Without development mode: with the launch argument that turns it off the app's own `__DEV__` reads false, and
    its bundle holds 3645 modules where the development bundle holds 3809. Of two recorded starts, one shows the
    logo in the same refresh as the buttons and the other one refresh later, 38 ms after them.
  - In German at the largest text with the phone on its side the terms line breaks "Nutzungsbedingungen" before its
    last letter. The line is not part of this change ([later] below).
  - The tablet is under 6.4. The small phone was not driven: the owner moved it to the splash pull request on
    2026-12-26 ([later] below).
- [x] 6.2 Recordings from the iPhone simulator, attached at the hand-over: the entrance, ten seconds of the resting
      page, and a start with reduced motion. The recording of the entrance, stepped frame by frame, shows the buttons
      in the page's first frame, the logo within a point of its start in the first frame that shows it, and no frame
      in which the logo or a text stands off its path.
  - Result: nine recorded starts of the development build, read per refresh. The buttons are in the page's first
    frame. The logo shows 30 to 42 ms later and stands within 0.1 pt of its start. In the two starts without a late
    refresh it stays within 0.8 and 0.9 pt of `land`, the second with the phone on its side. The name and the
    tagline stay within 0.25 pt of their rise, and their opacity within 0.03 once they are the strongest ink in
    their zone.
  - Correction: three of these starts were first noted here as without development mode, after 32, 42 and 35 ms.
    They ran in development mode: this build asks the bundler for a development bundle whatever the bundler's own
    switch says. The starts that ran without it are under 6.1.
  - In the seven other starts one refresh of the landing shows 32 to 35 ms after the one before, and the picture is
    one refresh late from then on: up to 5 pt at the logo's top speed. The page's frame callback saw 16.7 ms between
    each of its first 90 frames in the four starts where it was logged, two of them among those seven. So the late
    refresh comes from the simulator's screen on a busy computer, not from the page. 6.3 looks at it on the phone.
  - The entrance's time stops at `SETTLED`. Logged for one check in the `Entrance` story: the worklets of the landing
    and of a face run on each frame of the entrance and not once in the six seconds after it, while the rings move
    on. Two more recorded starts show the same pictures as two starts from before that change: the logo's top in each
    of the landing's first 27 refreshes, and the name's opacity and place in each refresh of its rise.
- [x] 6.3 Android phone: the same scenarios and recordings, what the screen shows before the buttons have their height
      and how long the buttons stand alone, a change of the language and a change of the text size while the page
      shows, each read frame by frame, the Android layout of 4.2 against the page, the system's back gesture, and
      TalkBack.
  - Apply note: the wait between the page's first frame and the logo's is measured in 6.2 and 6.3 with the bundle
    served without development mode. Up to 100 ms passes. Above that, stop: the wait goes back to design decision 6
    before the pull request opens.
  - Result of the first run, without a restart of the app on the phone. It ran in development mode: the bundler's
    switch for no development mode has no effect on this build. At rest the page draws at the display's 90 frames a
    second: 1350 frames in 15.0 s and 3552 in 39.5 s, none past its deadline, with 4 to 8 ms of GPU time a frame.
    The page's frames equal the Android layout of 4.2 to within 0.2 dp: the block at 644.4, the name at 383.3 and
    45.8 high, the tagline at 443.3 and 21.5 high. A sign-out with a session held since the start shows the page at
    rest and plays no entrance. There the buttons stand alone for 65 ms, then the logo and the texts show in place,
    and the rings 15 ms later. Before the page the screen is blank for a second while the account's database closes,
    as before this change. Dark follows the system in place. The system's back gesture from sign in and a return
    after 20 s behind another app show the page as it was left. With the system's transition animation scale at 0
    the page draws no frame in 9.5 s, and it draws again once the scale is back at 1. On its side the page shows the
    small logo and scrolls by a few dp, as before this change. The tree holds seven nodes that take the focus: the
    page, the name, the tagline, the two buttons at 48 dp and the two links of the terms line.
  - Result of the second run, with the app started anew, in development mode. For the entrance on a fresh start the
    phone's frame statistics count 1417 frames, 6 of them late, with a median of 12 ms and 13 ms at the 90th
    percentile. With the animation scales at 0 a fresh start shows the page at rest, and the app draws no frame in
    the six seconds after it. After a turn from one landscape to the other the rings stand around the logo. In
    German at twice the text size nothing overlaps: the tagline takes two lines and the terms line four.
  - TalkBack 17.2, read from its speech written on the screen: "grnyte. Heading", then the tagline, then the two
    buttons as buttons. It says each button's label twice ([later] below) and never reads the logo or the rings. The
    terms line was not reached with the keyboard's Tab key, so TalkBack's reading of it is not checked.
  - Result without development mode: with the dev menu's "JS Dev Mode" off the app's own `__DEV__` reads false, and
    its bundle holds 3744 modules where the development bundle holds 3910. Two fresh starts, read frame by frame:
    before the buttons have their height the screen shows the plain ground and no part of the page. Then the buttons
    and the terms line stand alone for 133 and 142 ms, and the logo shows at its start, with its top at 988 px. In
    development mode it was 145 and 146 ms. That is above the 100 ms of the apply note, so the wait went back to
    design decision 6. The owner chose on 2026-12-25 that the page shows as a whole, which is task 5.6.
  - Where the wait comes from, read from timing logs in the page, a sampling profile of the JavaScript and the
    phone's frame table, all taken out again: the page sets `known` 1 ms after the buttons' height reaches it, and
    the JavaScript is idle while it waits. The frame that mounts the page keeps the main thread for 975 ms. After it
    the main thread is busy for about 85 ms outside any frame, and only the next frame passes the buttons' height
    on. The logo shows two or three frames later. Without the rings' canvas the wait is the same. What the 85 ms
    hold was not found, and a Release build is not measured.
  - Tried on the phone and taken out again: the block hidden until the page knows its layout. Three frames show the
    plain ground, and one frame then brings the buttons, the terms line and the logo at its start.
  - A change of the language in the running app, recorded twice: the page mounts anew and plays no entrance. The
    old page stays for one long frame, of 145 and 133 ms. The buttons and the terms line then stand alone in the
    new language for 32 and 43 ms, and the logo, the texts and the rings show together at rest. The rings go on
    from where they stood: on a line above the logo each ring is within 3 px of where its pace before the change
    puts it.
  - A change of the text size while the page shows, to twice the size and back, in German: the system holds the old
    picture for 0.8 to 0.9 s and fades to the new one in 0.11 s. From the first frame of the fade the new picture
    holds the logo, the texts, the buttons and the terms line where that text size puts them, with the logo's top
    at 434 px at twice the size and at 654 px at the default. Nothing overlaps, the rings stand around the logo and
    move on without a jump, and no entrance plays. The app's tree did not start anew at either change.
  - Apply note, from the review: also turn the phone from one landscape to the other. The side insets swap there, so
    the page's column moves without a change of its size, and the rings follow the logo only through the column's own
    `onLayout`.
- [x] 6.4 The verification matrix of `/grnyte-verify-native`: dark, German, largest text, landscape, tablet,
      VoiceOver (from the accessibility tree, not by ear), errors and warnings. On the tablet the wave reaches the
      window's corners before it ends.
  - Result so far, on the iPhone simulator: dark, German, the largest and the smallest text and the phone on its
    side each fit, and so does the worst case that this simulator can show, German with dark, the largest text and
    the phone on its side. There the page scrolls, and the tree holds the name as a heading, the tagline, the two
    buttons, the terms line and its two links, with their German labels. The tree was checked, the speech not heard.
  - Errors and warnings: the bundler's log holds one warning, "Sending `onAnimatedValueUpdate` with no listeners
    registered.", three or four times when the signed-in app starts its first sync. It is a warning of React
    Native's own `Animated`, which the signed-in app's loading placeholders and fading images use and the welcome
    page does not. `2026-12-24-native-sign-in-pages` lists it as found before this change. Three starts of the
    welcome page logged no warning and no error.
  - Errors and warnings, from the review: a start of the development build with Reduce Motion on logs one warning
    of Reanimated, "Reduced motion setting is enabled on this device. This warning is visible only in the development
    mode." It names the system's setting, not a fault of the page.
  - Result, after the review: with the scaled ground the rings stand around the logo on a phone on its side, in nine
    pictures over three minutes, and a recorded start on its side plays the landing, the wave and the rising texts.
  - Result on the Android phone: dark, German, twice the text size, both landscapes and TalkBack are under 6.3. The
    bundler's log for the phone's runs holds the same warning of Reanimated, at the start with the animation scales
    at 0, and no warning or error from the page. Its one error line is the bundler's own, about a download of its
    developer tools.
  - Result, after the review's second round: both reviewers report no fault. One note from the driven page: on a
    phone on its side the smaller ground shows small closed rings of its own left and right of the logo's rings
    (kept: the owner chose it on 2026-12-25).
  - Result on the Android phone with other window sizes set on it: 360 x 640 dp and 820 x 1180 dp, each upright and on
    its side, and 852 x 883 dp for an opened foldable. In five recorded starts the page shows in one frame with the
    logo's middle in the window's middle, except on the small window's side, where the buttons leave less room.
    Nothing overlaps. On its side the small window ends below the second button and the page scrolls to the terms
    line; there the system's scroll bar shows on the plain ground for a moment before the page does. With the width
    alone halved and widened again while the page shows, the parts and the rings follow. These are Android's layouts
    on one device: a hinge and iOS are not covered.
  - Result on an 11-inch iPad simulator without development mode, 834 x 1210 pt: started upright and on its side, the
    page shows in one frame with the logo in the window's middle, the landing, the wave and the texts follow, and the
    rings fill the window's corners. Turned and turned back, the rings stay around the logo. Dark, German and German
    at the largest text fit, and there the page scrolls. With Reduce Motion on, the page stands at rest at once and
    the rings follow 5 ms later. The tree is as on the phone. At rest the buttons are 440 pt wide and start 197 pt
    above the window's end, as in the tablet literal, and the name stands within 1 pt of where that literal puts it
    in this taller window with a safe area of 32 pt, which is assumed.
  - The recordings of the simulators hold pairs of gaps of 0.1 to 0.19 s, about every 0.7 s, on the iPad and on the
    phone, and in the earlier recordings of 5.6 too. They go on after the entrance. Whether the page or the recorder
    makes them is open. The Android phone, a real device, had 6 of 1417 frames late (6.3). No iPhone was measured.
  - Not done on the tablet: the window's width alone, and the log in development mode.
  - The foldable and the small phone were not driven in the iOS simulator: the owner moved both to the splash pull
    request on 2026-12-26 ([later] below).
  - Apply note, from the review: on the tablet, also change the window's width alone, as a split view does. No view
    of the page changes its size then. The column moves, and its own `onLayout` reads the new place, so the rings
    stay around the logo.
- [x] 6.5 The sweep over the touched paths: prettier, eslint, the tests of `@grnyte/native`, the type check,
      `expo export` for both platforms, `lint:unused`, `lint:duplication`, `lint:health`. No web path is touched, so
      the two browser sizes do not apply: the app is driven in 6.1 to 6.4.
  - Result: prettier and eslint pass over the touched paths, the 868 tests of `@grnyte/native` pass in 94 files,
    `npm run check` passes, `expo export` bundles for iOS and for Android, and the three lints pass.
  - Result, after the review: prettier and eslint pass over the touched paths, the 80 tests in the 11 test files of
    the changed folders pass, `npm run check` passes and the three lints pass. `expo export` did not run again: the
    bundler built both platforms' bundles without development mode for the starts of 6.1 and 6.3.

## Discovered

- [later] #1515 At the largest text on the iPhone the landing starts 31.5 pt above the window's middle (6.1), so
  that the top of its bounce stays inside the safe area. The splash pull request decides how its logo and the
  landing's start meet there, and measures the text sizes in between.
- [later] #1565 TalkBack says each form button's label twice on Android. The button is not part of this change.
- [later] #1566 The terms line breaks a long word before its last letter in German at the largest text on a phone on
  its side. The line is not part of this change.
- [you] Not driven: a session that the server ends. The app holds its session encrypted, so that one session cannot
  be ended from outside the app without a write to the shared development stack. Its parts are driven: the page
  rests whenever the app was shown first, it rests with the notice when `endedByItself` is forced, and the
  `SessionEnded` story shows the look. `timeline.test.ts` holds the four cases of `start`.
- [later] #1515 The small phone (375 x 667) and the foldable closed, half open and open, in the iOS simulator: the
  frames against the literals of 3.3 and 4.2, the recorded start, and the matrix of 6.4. The splash pull request
  checks them, as the owner chose on 2026-12-26. The Android phone showed both sizes without a fault.
- [you] The entrance on a real iPhone: whether it runs without steps, see the gaps under 6.4.

## Workflow follow-up

- The recordings of 6.2 and 6.3 go to the maintainer before the review of the code, so that they can try the page
  on their devices first. The review goes ahead if they are away.
- Run `npm run issues:gate -- welcome-moving-background` before the pull request is marked ready for review.
- Archive the change before the pull request, once every task is done or moved to its own change.
- Pulling and knocking the rock, the next pull request of #1515, gets its own change. So do the splash image and
  the takeover on a signed-in start.
