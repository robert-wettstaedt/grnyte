# Design

## Context

See proposal.md for the why. What exists today:

- `apps/native/app.config.ts` has no splash, and no splash package is installed. `src/app/_layout.tsx` shows nothing
  until `guard()` has read the session store, then the retry page, the signed-out stack or the app.
- The welcome page (`src/auth/screens/welcome/WelcomeScreen.tsx`) shows nothing until it has read its own layout. Then
  it calls `onLayoutKnown`, the route (`src/app/signed-out/index.tsx`) lets the clock begin, and the page shows in one
  frame. `landFrom` in `place.ts` says how far below its place the logo starts: in the window's middle, but higher where
  the block of buttons is near or where the overshoot would leave the safe area.
- `src/logo/Logo.tsx` draws the logo from its shapes. `light()` in `src/logo/light.ts` is the light over the faces as a
  function of a time: it begins at 0.44 and ends at 1.62.
- The page backgrounds are `IOS_ROLES` in `src/theme/roles.ts`, and on Android Material's surface, which Compose works
  out from the violet at runtime.

How `expo-splash-screen` 58 behaves, read in its source:

- iOS lays the launch storyboard over the root view and removes it on `hide()`, by default without a fade.
- Android uses the system's splash. Until `hide()` it cancels every draw of the app's window, so layout runs and nothing
  is drawn. Then it fades the splash for 400 ms by default. The icon sits on a canvas of 288 dp, of which the system
  shows a circle of 192 dp. A square of 132 dp has a diagonal of 187 dp, so it fits. `hide()` only sets a flag: the app
  then draws its first frame, and the splash fades above it. The package does not say when it is gone. The flag never
  goes back, so only the first start of a process is held.
- `preventAutoHideAsync` has to be called in module scope. Without the native module every call does nothing.
- An image under `dark` is needed only if it differs: both platforms fall back to the light one.

Measured with the takeover's story on the iPhone simulator and an Android phone: a canvas that has just been mounted
draws its first picture one to three frames after the views around it.

Nothing here reads or writes synced data, and no server read, mutator or remote function is involved.

## Goals / Non-Goals

**Goals:**

- One picture from the launch to the landing or the takeover: no jump, no empty frame, no second logo.
- A start never gets stuck behind the splash.

**Non-Goals:**

- A shorter start. The splash covers the time the app needs.
- An Android start whose process still lives while its screen was thrown away. It is rare, and it stays as it is today:
  a moment of plain ground, and no takeover.

## Decisions

### 1. Expo's splash package and one image

`app.config.ts` gets the `expo-splash-screen` plugin: `image: './assets/splash.png'`, `imageWidth: 132`, and a
background for light and dark under `ios` and under `android`. The installed version is the newest that is at least
seven days old, because npm refuses younger ones here.

`assets/splash.png` is the logo at 528 px, four times 132, drawn from `apps/web/static/logo.svg` by
`scripts/splash.mjs` (new), in the way of `scripts/profile-avatars.mjs`. The colours in the config are literals: Node
reads that file, and it imports nothing from `src/`. A test holds the iOS ones to `IOS_ROLES`. Android's surface is
known only on a device, so its two literals are read from a screenshot of the app there and checked again in the release
build.

Alternative: the app icon as the splash, which is Android's default (effort 0, deviation 0). It has another size on each
platform, so the landing could not start from it.

### 2. One module holds the splash and ends it

`src/start/splash/splash.ts` (new) holds a flag and three functions:

- `holdSplash()`, called by the root layout in module scope: keeps the splash.
- `splashIsUp()`: whether this start's splash is still held or on its way out.
- `endSplash()`: ends it, and answers when it is gone. A page may call it again, as the welcome page does at each reading of
  its layout: every call gets the first one's answer. Where no splash was held it answers at once.

The first page stands still, as the splash shows it, until `endSplash()` has answered. Only then does its clock begin. So
nothing moves under a splash that is still seen, and the canvas has its picture before it is needed:

- iOS: it waits 0.1 s for the canvas and then hides the splash, which goes in one frame.
- Android: it hides the splash, which takes 0.1 s to fade over the same picture below it, and answers after 0.15 s.
  The fade is not reliable: in recordings the system often swaps the splash for the page in one frame. So the page has to
  be whole in its own first frame, and a canvas is not: in 5 of 16 starts the logo was missing for one to three frames.
  The logo's canvas therefore has `androidWarmup`, which paints its first picture into the view itself, under
  the canvas, where it stays: 0 of 16 starts. A splash that fades 0.05 s longer did not help.

A page whose logo stands elsewhere, as with reduced motion, cross-fades with the splash on Android for that tenth of a
second. The three times are first values, and the recordings of the release build decide them. The spec's fifth of a second is the
limit: if Android's fade is not over by then, the fade gets shorter and not the wait longer.

On iOS the splash's logo stands where its storyboard drew it until the first layout, which iOS may run inside its own
launch animation. Where the window has another size, a second logo then slid into the middle: in 5 of 17 starts of an open
foldable iPhone and in 1 of 14 closed ones. `placeSplash` in `app.config.ts` therefore writes a `customize(_ rootView:)`
into the generated `AppDelegate`, as `noWebCache` changes that file already, and lays the root view out at the window's
size without an animation: 0 of 19 starts. Alternatives: accept it (effort 0, deviation 0), or a patch of the package
(effort 1, and it has to be renewed with each version).

In Storybook the root layout does not hold the splash, since no page there would end it. The package then hides it by
itself.

| The start ends at           | Ended when                                    |
| --------------------------- | --------------------------------------------- |
| the welcome page            | it knows its layout. Then the clock begins    |
| the retry page              | it is mounted                                 |
| the app or the profile step | it is mounted, or after a second (decision 4) |

The welcome route is the only signed-out page a start can open on: `src/app/+native-intent.ts` sends every link to a
sign-in page to `/`. While the guard reads the session, the splash simply stays.

### 3. The landing starts at the splash's logo

`landing`, which replaces `landFrom`, says where the logo stands after a share of its way from the splash's logo: `x` and
`y` between the two middles, and `scale`, which begins at 132 over the page's logo size. It no longer knows the block.

- `x` is 0 in most windows. It is not where the insets of the two sides differ, as on some phones on their side.
- The share is `land(t)`, as today. Past the place, where `land` is above 1, a way from below is
  held to the room up to the safe area by the factor `min(1, room / (y * OVERSHOOT))`. This replaces starting higher. At
  the largest text on an iPhone the logo then passes its place by 24 dp and not by 27.
- The scale goes from 132 / size to 1 with the same share, and never goes below 1. In a low window the
  canvas of 76 dp is drawn enlarged for the first tenths of a second, so it is slightly soft while it moves.
- In a low window the logo starts behind the buttons. The page stacks it below them already, for the rock that is
  pulled there.

Alternatives: keep starting higher and accept that the logo jumps from the splash (effort 0, but the two no longer read
as one). A smaller splash logo in low windows is not possible: the image is fixed when the app is built.

### 4. The takeover lies over the app

`src/start/splash/SplashExit.tsx` (new) is mounted by `Screens` beside its page, over everything but toasts. When it
mounts it decides once whether the takeover plays. It ends the splash once `Screens` knows the profile and has mounted
the app or the profile step: on a slow Android build the takeover froze halfway while the app was mounted under it. A
device that has not synced its profile yet waits on a spinner, which the splash must not hide, so after a second the
splash ends without a takeover. The takeover plays where all of these hold too:

- `splashIsUp()`, so never after signing in.
- Motion is not reduced.
- The start is on `/`, the empty page over the tabs on which every start without a link stands first (`src/app/index.tsx`). A person who followed a link wants its page. Many of those pages are also sheets or modals, which iOS puts above the root view, so the takeover would be behind them. A tapped notification opens the app as its icon does today, so it stands on `/` too.

`Takeover.tsx` (new) is what plays, so its story can show it without a splash. It is a view that fills the window with the
page's background and holds a `Logo` of 132 dp in its middle, with `pointerEvents="none"` and hidden from screen readers.
It stands still until `endSplash()` has answered. On Android, where the splash fades by itself, that wait is part of the
animation, so a busy app cannot make it longer. Then one linear animation of half a second on the UI thread is its clock.
It follows real time: if the thread stalls while the app mounts, a part of the light is skipped and the end stays where it
is. `opening.ts` (new) has its numbers as plain functions:

- The light: the entrance's own `light()` from its start at 0.44, run 2.95 times as fast, so that the last face is back in
  its own colour at 0.4 s.
- The opening: from 0.35 to 0.5 s the whole view fades out and the logo grows to 1.12 of its size, eased out. It is a fixed
  end and not the app's spring, because a spring has none.

The app stands below it by then and goes on by itself. An account without a profile sees the profile step there.

The maintainer saw the takeover on both platforms and chose to keep the light (2026-12-26), over a plain short fade.

Alternatives: wait for the app's first page before opening (no fixed end, and the maintainer's limit is half a second); a
zoom through the rock (a large movement on every start); draw it above iOS's modals with `FullWindowOverlay` (it would
delay the page a link asked for).

### Effort and deviation

Effort: 0 a line, 1 under an hour, 2 a few hours, 3 most of a day. Deviation from the platforms' guidelines and
components: 0 the platform's own, 1 custom but small, 2 outside the guidelines once and for a moment, 3 the same but
lasting.

| Part                              | Effort | Deviation                                                                                                                                     | Closer to the platforms                                                                 |
| --------------------------------- | ------ | --------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------- |
| Splash with the logo              | 1      | 1: Apple allows a logo only where the first screen has it, which is so on the welcome page and not in the app. Android expects the app's icon | the page's plain background (0, 0)                                                      |
| Splash held until the page stands | 1      | 0: Android asks for it                                                                                                                        |                                                                                         |
| Landing from the splash's logo    | 1      | 1                                                                                                                                             |                                                                                         |
| Splash laid out before it shows   | 1      | 0: it cannot be seen, but it is Swift written into generated code                                                                             | wait for a fix in Expo's package                                                        |
| Takeover                          | 2      | 2: Apple wants the launch played down. Android lets an app animate the splash's end                                                           | a plain cut from the splash to the app (0, 0), or a short fade without the light (1, 1) |

Pages opened: [Launching](https://developer.apple.com/design/human-interface-guidelines/launching) in Apple's guidelines,
and [Splash screens](https://developer.android.com/develop/ui/views/launch/splash-screen) for Android, whose design rules
stand there and not in Material's.

## Risks / Trade-offs

- [The splash is never ended and the app looks frozen] → Three callers, `SplashExit` with a limit of a second, and tasks 4.1, 4.2 and 4.5 start into each of them.
  A start that fails before any of them shows an empty screen today.
- [Android's surface differs from the literal, as with another contrast setting] → The ground changes its tone by a step
  when the splash goes. Accepted.
- [The handover and the takeover add up to 0.65 s before a signed-in person sees the app] → Its end is fixed, touches pass through it, and the app loads below it.
- [A development build shows the splash differently] → Expo says so. The look of the splash is checked in a release build, or in a debug build with its bundle built in.

## Migration Plan

The dependency and the config change the fingerprint, so this arrives with a new build and not as an update over the
air. To undo it, revert the commit and build again.
