# Tasks

Tests come first in each group: the test is written, seen red, and then the code follows. Every number a test expects is
a literal from the design, not the code's own formula. All paths are below `apps/native/`.

## 1. The takeover

- [x] 1.1 `package.json` and the root `package-lock.json` (edit): `expo-splash-screen`. Verify: it is in range of Expo's list
      (`npx expo install --check`), and the installed app still starts with it, where every call does nothing.
- [x] 1.2 `src/start/splash/opening.ts` (new). Test first: at 0 no face is lit, the logo has its size and the view is
      opaque; the faces reach their brightest one after the other; no face is lit from 0.4 s on; the view is opaque until
      0.35 s and gone at 0.5 s; the logo never shrinks and ends at 1.12.
- [x] 1.3 `src/start/splash/splash.ts` (new). Test first, with the package mocked: a held splash is up until it is gone; the first end hides it, and a second one hides nothing and is answered with the first; iOS hides it after 0.1 s and answers then; Android hides it at once with a fade of 0.1 s
      and answers after 0.15 s; without a hold it is not up, and an end hides nothing and answers at once.
- [x] 1.4 `src/start/splash/Takeover.tsx`, `Takeover.stories.tsx` and `SplashExit.tsx` (new), and the list of components without a look in
      `src/stories.test.ts` (edit), which gets `SplashExit`. The story plays the takeover over a page. Verify: the type check, and the frames of a recording on the iPhone simulator against design decision 4.
- [x] 1.5 A first recording from the iPhone simulator and one from the Android phone go to the maintainer before the rest is
      finished. What does not depend on the look goes on meanwhile.

## 2. The landing

- [x] 2.1 `src/auth/screens/welcome/place.ts` and its caller `WelcomeScreen.tsx` (edit). Test first in `place.test.ts`:
      at the start the logo's middle is the window's middle and its side is 132 in every layout of `fixture.ts`; a page
      whose logo stands 20 dp off the middle has an `x` of 20; at the largest text the logo passes its place by 24 dp and
      no further; on a phone upright it passes it by 11.7 dp, as today. A logo that rests below
      the middle starts above its place and keeps its overshoot. The clamp to 0 and the block's part in
      `landFrom` go.

## 3. The splash

- [x] 3.1 `scripts/splash.mjs` and `assets/splash.png` (new). Verify: the test in 3.2 reads the file as 528 px square
      with clear corners.
- [x] 3.2 `app.config.ts` (edit): the plugin. Test
      first in `app.config.test.ts`: the image is there, `imageWidth` is `LOGO_SIDE`, and iOS has the backgrounds of
      `IOS_ROLES`.
- [x] 3.3 `src/app/_layout.tsx`, `src/app/signed-out/index.tsx` and `src/start/TryAgain.tsx` (edit): hold the splash,
      end it. `src/start/Screens.tsx` (edit): mount `SplashExit` beside its page, as in design decision 4. Verify: the type check, and each kind of start in 4.
- [x] 3.4 `AGENTS.md` (edit): `src/start/splash/`, who ends the splash, what a new first page has to do, the takeover's own curve, and that
      the look of the splash is checked in a release build, or in a debug build with its bundle built in.

## 4. Checks in a release build

One native build for each platform. The recordings are read frame by frame.

- [x] 4.1 iPhone simulator: starts without a session, with one, and with reduced motion, each light and dark. No empty
      frame, no second logo, nothing moves under the splash, and where the entrance or the takeover plays, the page's logo
      starts within 1 dp of the splash's. The times of design decision 2 get their final values.
- [x] 4.2 Android phone: the same, the signed-in start in a debug build with its bundle built in (a release build refuses
      the local server), and the two background literals against the page's. At least 16 signed-in starts, since a
      logo that is missing for a frame shows in one start of three. At the largest text no scroll bar
      flashes at the start.
- [x] 4.3 On its side (iPhone only: Android's home screen starts the app upright), at the largest text and at two sizes between: the landing starts at the splash's logo.
- [x] 4.4 The small iPhone (375 x 667) and the foldable iPhone, closed, half open and open: a recorded start upright and
      on its side, dark, German, the largest text, reduced motion and the screen reader's tree. The page's frames
      against the literals in `place.test.ts` and `rings.test.ts`. The page stays whole while the foldable is folded and
      opened.
- [x] 4.5 A start by a link to a page in a tab, by a link to a photo, by a link to a place on the map, and in Storybook: the splash goes each time and no takeover plays. A start by a notification stands on `/` like one by the icon: read in the code, not driven. A start into the retry page and one into the profile step, each with the
      answer that leads there written into the code for the check and taken out again: the splash goes. The same way, a start whose profile never arrives: the splash goes after a second, and the spinner shows. On Android also a second start after the
      screen was closed while the process lives: the app shows.
- [x] 4.6 The verification sweep: prettier, eslint, vitest, the type check, `lint:duplication`, `lint:unused`,
      `lint:health`, and the matrix of `/grnyte-verify-native`, which replaces the web's two browser sizes. No
      user-facing text, so no message keys.

## Discovered

- [x] D1 `[blocks-PR]` `app.config.ts` (edit): on the open foldable iPhone the splash's logo showed twice for a moment in
      5 of 17 starts (design decision 2). Test first in `app.config.test.ts`: the hook lays the root view out at the window's
      size without an animation, is not written twice, and a changed launch code fails the build. Verify: at least 16
      recorded starts on the open foldable, none with a second logo.
