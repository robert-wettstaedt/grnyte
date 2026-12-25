# Design

## Context

The native welcome page (`apps/native/src/auth/screens/WelcomeScreen.tsx`) is a scroll view on the theme's background
with the icon as a picture, the name, the tagline, the notice of an ended session, two native buttons and the terms
line. Its logo and texts stand in the middle of the room above the buttons. The app has no splash configuration yet.

The app already ships Skia (`@shopify/react-native-skia`, used for the map's marker pictures), Reanimated 4 and
`react-native-worklets`, so this change needs no native build. The React Compiler is on: a helper called from a
worklet is a module-level function that starts with `'worklet'`.

The native buttons (`src/auth/ui/ActionButton`) take their height from SwiftUI and Compose, and the page's code hears
of it one layout after everything else. Decision 6 holds what was measured about that.

Several sketches were made for #1515. The one that was chosen has one effect that lasts, the rings, and one chain of
cause and effect at the start: the logo lands, the light comes up on its faces, and the land answers with a wave
that leaves the rings behind. Everything that moved without a cause was dropped from the sketches: a band of light
across the logo, a logo that floats, lights that wander and a glow under the logo.

## Goals / Non-Goals

**Goals:**

- The chosen sketch of #1515 on both platforms from one implementation: the rings with their heavier fifth lines,
  the landing logo, the light on its faces, the wave that answers the landing, and the rising name and tagline.
- The logo starts in the middle of the window, where the splash logo of a later pull request will stand, wherever
  the buttons leave room for it there.
- Everything that moves on the page is a function of one number, so that it can be stopped, resumed, shown at any
  moment in a story and tested in Node.
- Readable text over the background, by a test that draws the real background.

**Non-Goals:**

- Pulling and knocking the rock (the next pull request of #1515).
- The splash image and the takeover on a signed-in start (a later pull request of #1515).
- A control on the page that stops the motion. The system's reduced motion setting does.
- A reaction to the systems' contrast settings. The page meets the contrast of the spec without them.
- Two columns in a low window.

## Decisions

### 1. One clock, and everything is a function of it

`src/auth/screens/welcome/useClock.ts` holds `useClock(entrance, inFront)`: a Reanimated shared value in seconds. It
stands at 0 for an entrance and at `SETTLED` (12 s) otherwise, and with reduced motion it is set to `SETTLED` and
stays there. It begins to run when the page first knows its layout (decision 6).

`useFrameCallback` adds each frame's time to it, at most 100 ms per frame, so the first frame after a pause moves
nothing visibly. The frame in which the clock begins adds nothing. Measured without that rule, the logo's first frame
was 0.8 points into its path in the running app and 15 points, 61 ms, at a cold start. The callback runs only once the
clock has begun, while `inFront` is true and reduced motion is off.

The page's parts do not read the clock itself. They read the page's time: the clock's while this page knows its
layout, and a negative number before. At a negative time nothing of the page shows (decision 6).

At `SETTLED` every part is at rest: the logo in its place, every face at its own colour, the name and tagline risen,
the wave long passed and the rings at their calm pace. So "at rest", "reduced motion" and "a story of the resting
page" are the same thing: a clock that stands at 12.

Alternatives: Reanimated's `withSpring`, `withDelay` and `withRepeat` per property, or its CSS animations. They
cannot be shown at a chosen moment in a story, they restart when the keyed page remounts on a language change, and
stopping them means cancelling each one.

The clock lives in the route (`src/app/signed-out/index.tsx`), above the page that is keyed by the language, so a
language change keeps the time. The page takes it as a prop, with the function that begins it. The route passes
`useIsFocused()` of `expo-router` as `inFront`, as `src/ui/pill/screen/FocusedScreen.tsx` does. In the background the
system delivers no frames, so the clock stops by itself.

### 2. The timeline

`src/auth/screens/welcome/timeline.ts` and `src/logo/light.ts` hold pure functions of the clock, each a worklet, in
seconds since the entrance began. Where a part is "eased out" over a span, it follows `1 - (1 - x)^3` with `x` from
0 to 1.

| Part    | From                         | Function                                                                                                                                                                                                                                                              |
| ------- | ---------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Landing | 0                            | `land(t) = 1 - e^(-5.1 t) (cos 6.8 t + 0.75 sin 6.8 t)`: a spring with damping ratio 0.6. It first reaches 1 at 0.33 s, passes it by 9.5 % at 0.46 s and is within 1 % from 0.74 s. The logo's offset is `from * (1 - land(t))`, with `from` the start of decision 6. |
| Faces   | 0.44, 0.53, 0.62, 0.71, 0.80 | In the order of the logo file's paths, each face's light rises from 1 to 2.2 in 0.12 s and falls back in 0.7 s, both eased out. Its colour is its fill times the light, capped per channel. The last face is back at its own colour at 1.62 s.                        |
| Wave    | `WAVE`, 0.33                 | The moment the landing first reaches its place. For 1.2 s a front runs outward from the logo's middle and slows: `front = 0.1 + (reach - 0.1) * (1 - (1 - u)^1.5)` in units of the ground (decision 4), with `u` from 0 to 1. `wake = 1 - u^2` is its strength.       |
| Rings   | always                       | The levels sink by `sunk(t) = 0.16 t`, and from `WAVE` by a further `0.6 * (1 - e^(-(t - WAVE) / 0.45))`: the wave pushes the rings outward, and they slow to their calm pace of one ring distance every 1.6 s.                                                       |
| Ground  | always                       | The two waves of the ground drift at 0.35 and 0.27 radians per second.                                                                                                                                                                                                |
| Name    | 0.8                          | `rise`: opacity 0 to 1 and 8 dp upward in 0.4 s, eased out.                                                                                                                                                                                                           |
| Tagline | 0.95                         | The same. It has risen at 1.35 s.                                                                                                                                                                                                                                     |

`WAVE` is not a number of its own: it is the first time at which `land` is 1, computed from the spring's two
constants, so the wave leaves when the logo arrives however the spring is tuned.

The texts rise after the wave's bright lines have passed their place, which on a phone is at about 0.8 s for the
name and 0.9 s for the tagline. The entrance is over at 1.62 s.

The landing passes its target although no finger threw the logo. `apps/native/AGENTS.md` says new motion uses the
spring without bounce. The landing is the one exception, named there, because the sketch that was chosen for #1515
has it. `src/ui/motion/useSpring.ts` is not used: it runs on React Native's `Animated` and cannot pass its target.

### 3. The logo is drawn from its shapes

`src/logo/faces.ts` holds the tile and the five faces as the path strings of `apps/web/static/logo.svg`, in its box
of 512. A test reads that file and compares paths and fills, so the two cannot drift apart. `src/logo/Logo.tsx`
draws them in a Skia `Canvas` of the logo's size. Each face's colour is a derived value of the clock, so no frame
passes through React.

The six fills live in `src/theme/brandArt.ts` with the other colours of this page, so the rule "no colour literal
outside the theme" needs no new exception.

The landing is a transform on the view around the canvas (`useAnimatedStyle`), not part of the logo, because the
splash pull request reuses the logo without it.

### 4. The background is one shader

`src/auth/screens/welcome/rings.ts` holds the shader's source (SkSL) and `ringUniforms`, the worklet that turns the
clock, the logo's place and the scroll offset into its uniforms. `Backdrop.tsx` draws it on a `Canvas` that fills the
window behind the scroll view and takes no touches. The scroll view is Reanimated's, and its offset comes from
`useScrollOffset`.

- The ground has a height: a hill centred on the logo's resting place plus two slow waves. Its unit is the window's
  width, and at most 440 dp, the width of the page's own content, so a tablet shows the rings at a phone's size. In a
  low window the logo is smaller, and the unit shrinks by the same share, so the rings keep their size against the
  logo.
- A point is on a ring when its height is near a level, measured with the slope, so a ring keeps its width where
  the ground is steep and where it is flat. Levels are 0.26 apart and sink over time, so rings grow outward. Higher
  rings are brighter and take the rock's colour, lower ones the violet.
- Every fifth ring is heavier: 2.1 dp wide and a tenth more opaque, where the others are 1.1 dp wide. A ring keeps
  its number while it grows, so the heavy ring stays the heavy one.
- Rings show only inside the wave's front, which has an edge 0.18 units soft. Before `WAVE` the front is 0 and
  nothing shows. After the wave it stays at `reach`.
- Behind the front the rings are drawn once more, 2 dp wide, in a bright colour: strongest 0.1 units behind the
  front, gone 0.38 units behind it, times `wake`.
- `reach`, where the front ends, is 1.23 units, or the distance to the farthest point of the window above the
  fade's end plus the front's edge where that is more. So no ring is left to appear when the wave ends, on a tablet
  either.
- Everything is multiplied by the fade of decision 5.
- The shader returns transparent pixels where it draws nothing. The ground is the page's own background view, so the
  shader needs no ground colour and Material's surface on Android stays the theme's business.
- The shader has no time uniform. `ringUniforms` computes the phases, the levels' offset within one ring distance
  and the count of rings that have passed, modulo five, with JavaScript's numbers and passes them wrapped, so
  nothing loses precision however long the page stays open.
- If the shader does not compile on a device, `Backdrop` draws nothing and the page stands on its plain ground.

The ground in numbers, with `p` the offset of a point from the logo's resting middle in units, and `a` and `b` the
two drifting phases:

- Height, the two waves plus the hill:

  ```
  0.28 sin(5.1 (p.x + 0.5) + 1.3 (p.y + 0.74) + a)
    + 0.3 cos(3.4 (p.y + 0.74) - 2.1 (p.x + 0.5) - b)
    + 2.6 e^(-3.2 |p|^2)
  ```

- Levels: `-0.6 - s + 0.26 n` for every whole `n`, with `s` the part of `sunk` within one ring distance. Rings are
  drawn up to a level of 2.6.
- A ring's opacity is `0.16 + 0.5 k`, with `k` its level's share of the way from -0.6 to 2.8. Its colour goes from
  `#a855c8` at the bottom to `#ebd1bf` at the top on the dark ground, and to `#96684e` on the light one.
- The bright lines are `#f6e3d3` on the dark ground and `#701f81` on the light one.

Alternative: the sketch's way, tracing the rings as lines in JavaScript on every frame. That is work on the UI thread
for every frame, where the shader is a few operations per pixel on the GPU.

### 5. Where the rings thin out

They fade linearly from the logo's upper edge to whichever comes first: the top of the block that holds the notice,
the buttons and the terms line, or 2.2 logo heights below the logo. Both edges come from the layout that the page
has read (decision 6), and no ring shows before that.

The fade is what keeps the texts readable. Measured on the drawing itself over more than a minute of motion in a
phone's window, the worst contrast once the texts have risen is 4.2 to 1 behind the name and 5.9 to 1 behind the
tagline and below it (Android, dark). A fade that held the rings at full strength down to the tagline, as the sketch
did, gave 2.3 to 1 behind the name in an earlier measurement on the same ground. The test of decision 9 keeps the
bound of the spec.

### 6. The logo's place is the layout's own, and the page waits for it

The page keeps today's layout. The logo, the name and the tagline stand as a group in the middle of the room above the
block with the notice, the buttons and the terms line. Where no room is left, the group stands at the top and the page
scrolls. No number of that place is computed, so it holds at every text size and in every language.

Measured on today's page, in debug builds:

- On the iPhone simulator the page's code sees two layouts. In the first both buttons are 0 high. In the second each
  is 50.3 pt high and the logo stands 50.3 pt higher. The second reaches the code 19 to 80 ms after the first in the
  running app, and 242 ms after it at a cold start.
- The screen shows only the second. In five recordings that were read frame by frame, four in the running app and one
  of a cold start, the first frame of the page has the buttons at their height. In the one that showed the logo from
  the start, it stood in its final place from that frame on.
- The parts do not grow with the text scale. A button is one line of the body type plus 30 pt, and its label wraps
  from the first accessibility size on. At that size, a scale of 1.79, the two buttons are 63.7 and 97.7 pt high,
  where growing with the scale would give 90 each. The terms line is 38.3 pt high at the default size and 201 pt at a
  scale of 2.64, where it would give 101.
- On the Android phone the code sees the same two layouts: both buttons 0 high, then 48 dp each, with the logo 48 dp
  higher. Before the buttons have their height its screen shows the plain ground and no part of the page. A page that
  showed its block from the first frame had the buttons and the terms line standing alone before the logo could
  show: for 133 and 142 ms at the app's start, served without development mode, and for 32 to 65 ms inside the
  running app (task 6.3). On the iPhone simulator the same page showed them alone for up to 42 ms (task 6.2).

So the page waits for the second layout and takes its numbers from it:

- Each button stands in a plain view of its own, which reports its height with `onLayout`. Once both have one, the
  page reads the logo's box and the block's top, relative to the scroll view's content, into a shared value of its
  own, and tells the route, which begins the clock (decision 1). The group with the logo and the texts reports its
  layout too, so a later layout, after a turn of the window or a change of the text size, is read the same way and
  only replaces the numbers.
- The logo stays in the page's flow. The landing is a transform on the view around it, `from * (1 - land(t))`, so at
  rest the transform is 0 and the logo stands exactly where the layout puts it.
- Until this page has read its layout, its time is negative (decision 1). At a negative time the column that holds
  the logo, the texts and the block is transparent, and the rings show nothing. So nothing of the page shows before
  its layout is final, and the page first shows as a whole: at the entrance, at rest, and when a change of the
  language mounts the page anew. Nothing moves a second time, and no part of the page stands alone.
- The column's transparency is an animated style on the page's time, from which the landing and the rings take
  theirs, so the block and the logo show in the same frame. Once this page has read its layout its time stays the
  clock's, so a later layout never hides the page again.
- A change of the text size or of the window while the page shows is not hidden. The page lays out anew as every page
  does, in two steps where the buttons take their new height a layout later, and the logo and the texts follow in the
  flow. The rings follow with the next read.
- Tried on the iPhone simulator on a copy of today's page, with the block shown from the first frame: at the default
  text size the logo appears 57 ms after the buttons, which is three to four frames, at its start, and then follows
  `land` to within a point. At the first accessibility size it appears as early, at its start. At a cold start the
  buttons stood alone for one recorded frame.
- On the built page, recorded and read frame by frame (task 5.6): on the iPhone simulator and on the Android phone
  the frame before the page shows the plain ground, and the next one holds the logo at its start, both buttons and
  the terms line. A change of the language on the phone shows the plain ground for 40 ms between the old page and
  the new one.

`src/auth/screens/welcome/place.ts` holds the two rules that are left, as pure functions:

- `logoSize`: 132 dp, and 76 dp where `windowSize` of `src/shell/windowSize.ts` calls the height compact.
- `landFrom`: how far below its resting place the landing starts, from the window's height, the safe area's top and
  the layout that the page has read. The landing starts in the middle of the window, where the splash logo will stand.
  Where the logo would there come closer than the page's gap of 16 dp to the block, as on a phone on its side, it
  starts that much higher. It never starts above its resting place, and never so far below it that the top of its
  overshoot would leave the safe area. How far `land` passes its target comes from the spring's two constants, as
  `WAVE` does. The scroll view fills the window, and the page stands unscrolled when an entrance begins, so the
  content's top is the window's there.

Alternatives:

- An estimate of the place from fixed sizes that grow with the text scale, so that the landing could start in the
  page's first frame. The measurement rules it out: it is wrong from the first enlarged size on, and it needs a table
  of sizes for each platform.
- A height that is reserved for each button. It is one more number for each platform, it is wrong where a label wraps,
  and it is too tall at small text.
- Reading the boxes before the first frame is drawn, in `useLayoutEffect`. It was tried: the read sees the first
  layout, in which the buttons are 0 high.
- Reanimated's `measure` on the UI thread. It reads the same boxes, but the signal that the layout is final is
  `onLayout`, which arrives on the JavaScript side, so the read there needs no second hop.
- A logo that is placed absolutely at the place that was read. It starts as smoothly, but stands a frame behind the
  layout whenever that changes.
- The block shown from the page's first frame, with only the logo, the texts and the rings waiting. It was built
  first, so that the buttons could be pressed a few frames earlier. On the Android phone they then stood alone for
  133 and 142 ms at the app's start, above the 100 ms that read as at once, and the page appeared in two steps. The
  owner chose the page as a whole on 2026-12-25.
- React state that renders the block once the layout is known. The block would show a render apart from the logo,
  whose time is a shared value.

### 7. The entrance plays when the page opens the app

`src/app/_layout.tsx` holds as state whether nothing but the signed-out pages was shown since the app's start: true
at first, and false for good as soon as its view is the app or the page that offers to try again. It reaches the
welcome route as `opensApp` the way `endedByItself` does, through `SignedOutRoot` of
`src/auth/signedOut/RootContext.ts`. The route reads both when it mounts: its clock stands at 0 where `opensApp` is
true and `endedByItself` is not, and at `SETTLED` otherwise, and begins when the page knows its layout (decision 6).
`timeline.ts` holds that rule as `start`, so that a test pins it.

The route is the first page of the signed-out stack and stays mounted under the others, so it mounts once per stay on
those pages. No other signed-out page can be the first: `src/app/+native-intent.ts` rewrites a link to one of them to
`/` when the link starts the app, so that the app starts as any launch does (`auth/native-sign-in-pages`), which
without a session is on the welcome page. A route that mounts after a sign-out, or after a session that ended while
the app was showing, finds `opensApp` false.

`endedByItself` is part of the condition for one rare start: the app is opened while it clears the device after a
session that ended during a run in the background. Nothing else was shown then, so `opensApp` is true, and the notice
comes with the first view. That page starts at rest, as every page with the notice does.

Alternative: a module-level flag that the route reads and clears when it mounts. React may render a mount more than
once, and a later render would find the flag cleared.

### 8. Reduced motion is known before anything moves

`src/loading/reducedMotion.ts` answers `false` until its own asynchronous read returns. On a start with reduced
motion the entrance would begin and then stop. The hook now answers what Reanimated read synchronously at the app's
start (`useReducedMotion` of `react-native-reanimated`) until its own read and its listener take over. Its nine other
callers get the same first answer.

### 9. Tests draw the real shader

`canvaskit-wasm` becomes a dev dependency of `@grnyte/native`, pinned to the version Skia depends on, which is
installed already. In Node it compiles the same SkSL and draws it to pixels. `rings.test.ts` checks:

- the shader compiles, and `ringUniforms` gives exactly the uniforms the shader declares;
- until `WAVE` every pixel is transparent, and during the wave every pixel beyond the front is;
- the bright lines change the picture only in the band behind the front;
- at and below the fade's end every pixel is transparent;
- two pictures whose rings are one ring distance apart differ, because another ring is the heavy one, and
  `ringUniforms` gives the same count for times that are five ring distances apart;
- over five layouts of the page, both appearances and both platforms' grounds, the name's and the tagline's zones keep
  the contrast of the spec against every pixel, at several moments from the one at which the tagline has risen.

The five layouts are literals in the test: a phone upright, where the fade ends at the block; a tablet, where it ends
2.2 logo heights below the logo; a phone on its side, with the small logo and the block right below the texts; the
largest text; and the Android phone, whose texts are taller. Each is worked by hand from the sizes of the parts as
measured for decision 6 and from the page's gaps. Tasks 6.1 and 6.3 hold them against the page.

The timeline, the faces' light, the place and the shapes have plain tests. There is no component test runner, so the
components are checked through their stories on a device.

The seams under test, each a module's public functions:

| Seam                                                            | Catches                                                          | Misses                                                          |
| --------------------------------------------------------------- | ---------------------------------------------------------------- | --------------------------------------------------------------- |
| `faces.ts` and `brandArt.ts` against `apps/web/static/logo.svg` | A shape or a fill that drifts from the logo.                     | How the canvas draws them: task 4.3.                            |
| `light.ts`                                                      | When each face brightens, how far, and that it settles.          | The drawing.                                                    |
| `timeline.ts`                                                   | The course of the entrance, and whether it starts at all.        | That the route feeds it the clock and the two values: task 5.3. |
| `place.ts`                                                      | The logo's size, and where the landing starts in a given layout. | That the page reads the layout it has: tasks 5.2 and 6.1.       |
| The shader of `rings.ts`, drawn in Node                         | What the background shows, as pixels.                            | The device's own drawing, and the ground that Android derives.  |

Each test is written and seen red before the code that turns it green, one at a time and not all tests first. An
expected number comes from this design or from a measurement, as a literal, never from the code under test.

### 10. A screen reader does not wait for the rise

A view with opacity 0 is hidden from VoiceOver and TalkBack. The name and the tagline each stand in an outer view
that is the accessible element, with the text as its label and the name as a heading, and the rise moves an inner
view. The two canvases are no elements.

Before the page has read its layout its whole column is transparent (decision 6). So a screen reader finds nothing
of the page for that wait, and the complete page from the frame in which it shows.

### 11. The tagline takes the primary text colour

The muted colour has 3.4 to 1 on the plain light ground of iOS, below the 4.5 to 1 that text of its size needs, and
less where a ring passes behind it. The primary colour keeps the contrast of the spec. The name keeps its type.

## Checked before building by hand

What the systems and the installed libraries offer for each part, and what was taken:

| Part                                  | Checked                                                                                                                                                                                                                                                                                                                                                                                                                                                                 | Taken                                                                     |
| ------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------- |
| Rings that grow and follow            | A picture or a clip of the rings: it cannot follow the logo's place, the fade, the appearance or the scroll, and it cannot stand still at a chosen moment. `react-native-svg`, installed: the rings would be traced in JavaScript on every frame. Reanimated's layout and CSS animations move views and draw no lines. Skia's shader.                                                                                                                                   | Skia's runtime shader, which is installed.                                |
| A logo whose faces light up           | The icon's picture: one picture, so no single face can brighten. `react-native-svg` with animated fills: it could. Skia draws the rings anyway, and task 1.1 showed that its canvas appears in the same frame as the views around it.                                                                                                                                                                                                                                   | Skia paths.                                                               |
| A landing that passes its place       | The systems' own transitions between two screens: there is one screen. `src/ui/motion/useSpring.ts`: it never passes its target. Reanimated's `withSpring` with a damping ratio of 0.6: the same curve, but a second mechanism beside the clock, which no story can show at a chosen moment.                                                                                                                                                                            | The spring's closed form as a function of the clock.                      |
| Texts that rise                       | Reanimated's `entering` animations and CSS transitions: they play on every mount, so also when the keyed page remounts on a language change.                                                                                                                                                                                                                                                                                                                            | A function of the clock.                                                  |
| The logo's place                      | The page's own layout: it puts the group in the middle of the room above the buttons at every text size, and the screen showed it complete from its first frame (decision 6). `onLayout` tells the code when the buttons have their height. A read before the first frame, in `useLayoutEffect`, sees them at 0. Reanimated's `measure` reads the same boxes on the UI thread, a hop away from that signal. A reserved height or an estimate is wrong at enlarged text. | The layout as it is, `onLayout` as the signal, and one read of the boxes. |
| Showing the page as a whole           | The systems' splash: it covers only the app's start and belongs to the splash pull request. React state that renders the block once the layout is known: the block would show a render apart from the logo. Reanimated's `entering` animations: they play on every mount and bring a fade that nobody asked for. An animated style on the page's time, which the landing follows too.                                                                                   | One animated style on the page's column.                                  |
| Holding still when not seen           | `useIsFocused` of `expo-router`, in use in `src/ui/pill/screen/FocusedScreen.tsx`. React Native's `AppState`: not needed, the system delivers no frames in the background.                                                                                                                                                                                                                                                                                              | `useIsFocused`.                                                           |
| Reduced motion, before anything moves | The app's hook in `src/loading/reducedMotion.ts`: it follows the setting, but its first read is asynchronous. Reanimated's `useReducedMotion`: synchronous, but it keeps the answer of the app's start.                                                                                                                                                                                                                                                                 | Both: Reanimated's answer is the hook's first one.                        |
| Knowing that the page opens the app   | The router's state: it does not say what was shown before the first route. The splash's own API: it belongs to the splash pull request. `SignedOutRoot` of `src/auth/signedOut/RootContext.ts`: it already carries what the root layout knows to the signed-out routes.                                                                                                                                                                                                 | A field on `SignedOutRoot`.                                               |
| Testing a drawing                     | The app has no component test runner. `canvaskit-wasm` is the same Skia for Node and is in `node_modules` already, as Skia's own dependency.                                                                                                                                                                                                                                                                                                                            | `canvaskit-wasm` as a dev dependency.                                     |

## Effort and deviation

What each part costs to build, and how far it departs from the two platforms' guidelines and from the components the
systems and Expo offer.

- Effort: 0 is a line, 1 is under an hour, 2 is a few hours, 3 is most of a day.
- Deviation: 0 is the platform's own component or behaviour. 1 is custom work that is small or moves the way the
  guidelines describe. 2 is outside the guidelines, which advise against it or have no place for it, once and for a
  moment. 3 is the same, but lasting.

| Part                                                                               | Effort | Deviation | Why                                                                                                                                                                                                                              | Closer to the platforms (effort, deviation)                                                                                                    |
| ---------------------------------------------------------------------------------- | ------ | --------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| Rings that keep moving behind the logo                                             | 3      | 3         | Neither platform has a background that moves, and both ask that motion answers something. No component of the systems or of Expo draws it, so it is a shader of its own with a clock, a pause and tests.                         | Rings that slow to a stop a few seconds after the entrance (3, 2). Still rings from the same drawing (2, 1). The plain ground of today (0, 0). |
| The wave that brings the rings                                                     | 2      | 2         | Decoration across the window that the person did not cause. It happens once, and on the page the landing causes it.                                                                                                              | The rings fade in (1, 1).                                                                                                                      |
| Every fifth ring heavier                                                           | 1      | 0         | A detail of the drawing with no motion of its own. It adds nothing to the rings' deviation.                                                                                                                                      | None needed.                                                                                                                                   |
| The logo drawn from its shapes                                                     | 2      | 1         | A canvas in place of the icon's picture. At rest it looks the same.                                                                                                                                                              | The picture as today (0, 0), which rules out the light on the faces.                                                                           |
| The logo's place and size                                                          | 2      | 0         | The layout is the platform's own and stays as it is today. The page waits until its code knows that layout before it shows, and the logo is larger where the window has the room.                                                | None needed.                                                                                                                                   |
| The landing that passes its place                                                  | 1      | 1         | Apple's talk on springs takes no bounce as the default and names a playful or physical feel as a reason to add one. Material's movement may pass its target. It is the one exception to this app's own spring, which never does. | The same landing, settling without passing its place (1, 1), and no exception to the app's rule.                                               |
| The light on the faces                                                             | 1      | 1         | Decoration inside the logo, once, caused by the landing.                                                                                                                                                                         | Left out (0, 0).                                                                                                                               |
| Name and tagline rising                                                            | 1      | 1         | A short fade and rise is how content enters on both platforms. Here the page's clock times it, not the system.                                                                                                                   | None needed.                                                                                                                                   |
| The tagline in the primary text colour                                             | 0      | 1         | Both systems give a second line their secondary colour. On iOS in light that colour has 3.4 to 1 on the plain ground, below the 4.5 to 1 this change asks of the tagline.                                                        | The secondary colour as today (0, 0), which stays at that contrast and loses more over a ring.                                                 |
| When the entrance plays, the still page with reduced motion, nothing moving unseen | 2      | 0         | What both platforms ask for.                                                                                                                                                                                                     | None needed.                                                                                                                                   |
| Buttons, terms line and notice                                                     | 0      | 1         | The platforms' own buttons, unchanged. They show with the rest of the page, a few frames after it mounts: one transparent column, where a page of the systems shows its controls with its first frame.                           | Shown from the page's first frame (0, 0). On the Android phone they then stand alone for 133 and 142 ms at the app's start.                    |

Nothing a person operates departs from the platforms, apart from the few frames the buttons wait for the page: the
buttons, the pages' order and transitions and the type stay the systems' own. The moving rings are the one lasting
departure, and they are the content of #1515. The wave, the landing's bounce and the light are over within two
seconds of the app's start.

## What moves

Every change a person can see on this page, and how it moves:

| Change                                                       | Motion                                                                                                                                                                                                                                                                                                       |
| ------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| The app starts on the page                                   | Nothing of the page shows until its code knows its layout (decision 6), a few frames after it mounts. Then the buttons, the terms line and the logo show in one frame. The logo stands in the middle of the window, or as low as the buttons leave room, moves to its place and passes it once (decision 2). |
| The faces take the light                                     | Each brightens and settles, one after the other, while the logo passes its place.                                                                                                                                                                                                                            |
| The rings appear                                             | A wave runs outward from under the logo when it first reaches its place. The rings show where it has passed, bright lines trail its front, and the rings rush outward and slow to their calm pace.                                                                                                           |
| Name and tagline appear                                      | They rise 8 dp and fade in, 0.4 s each and 0.15 s apart, once the wave's bright lines have passed their place.                                                                                                                                                                                               |
| Buttons, terms line, notice                                  | No motion. They show in the same frame as the logo, the first one that shows the page, and work from then on.                                                                                                                                                                                                |
| While the page is in front                                   | The rings grow outward, one ring distance every 1.6 s. Nothing else moves.                                                                                                                                                                                                                                   |
| The logo is touched                                          | No answer yet. Pulling and knocking the rock is the next pull request.                                                                                                                                                                                                                                       |
| Another page opens above                                     | The system's own transition. This page holds still from its start.                                                                                                                                                                                                                                           |
| Back to the page                                             | The system's own transition. The rings go on from where they stood.                                                                                                                                                                                                                                          |
| The app leaves and comes back                                | It holds, and goes on without a jump.                                                                                                                                                                                                                                                                        |
| The page appears after a sign-out or an ended session        | No motion of its own. The whole page appears at rest at once, a few frames after it mounts. The app switches its two trees without a transition, as today.                                                                                                                                                   |
| A button is pressed                                          | The platform's own feedback.                                                                                                                                                                                                                                                                                 |
| The appearance changes                                       | It switches at once, as on every page.                                                                                                                                                                                                                                                                       |
| Reduced motion is turned on or off                           | On: the resting page, at once. Off: the rings start from rest. Both happen while the person is in the system's settings.                                                                                                                                                                                     |
| The language changes                                         | The page is keyed by the language, as every page, and mounts anew. The ground is plain for a few frames, and then the whole page shows in the new language, at the clock's time, which goes on.                                                                                                              |
| The window turns, folds or resizes, or the text size changes | The page lays out anew inside the system's own animation. The logo and the texts take their new place with the layout, in two steps where the buttons take a new height a layout later, and the rings follow when the page has read it.                                                                      |
| The page scrolls                                             | The rings follow the logo exactly.                                                                                                                                                                                                                                                                           |
| Sound and haptics                                            | None. Nothing in the entrance is caused by the person, and a haptic answers something they do.                                                                                                                                                                                                               |

## Guidelines

| Page                                                                                                                                                         | Where this design differs                                                                                                                                                                         |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [Apple: Launching](https://developer.apple.com/design/human-interface-guidelines/launching)                                                                  | It fits: the logo is part of the first screen. Until the splash pull request there is no launch image that matches it.                                                                            |
| [Apple: Onboarding](https://developer.apple.com/design/human-interface-guidelines/onboarding)                                                                | It fits: nothing has to be watched, the buttons are there as soon as the page shows.                                                                                                              |
| [Apple: Motion](https://developer.apple.com/design/human-interface-guidelines/motion)                                                                        | It differs: the rings, and the wave that brings them, are decoration, not feedback. That is the point of #1515. Nobody waits for them: the buttons work as soon as the page shows.                |
| [Apple: Animate with springs (WWDC23)](https://developer.apple.com/videos/play/wwdc2023/10158/)                                                              | It fits: no bounce is the default, and a playful or physical feel is a reason to add one. The landing is the one motion here that passes its target.                                              |
| [Apple: Color](https://developer.apple.com/design/human-interface-guidelines/color) and [Material 3: Color roles](https://m3.material.io/styles/color/roles) | It differs: the tagline is secondary content, for which both systems have a quieter colour. It takes the primary one, for the contrast of decision 11.                                            |
| [Apple: Accessibility](https://developer.apple.com/design/human-interface-guidelines/accessibility)                                                          | It fits: with Reduce Motion the page is a still picture.                                                                                                                                          |
| [Material 3: Motion](https://m3.material.io/styles/motion/overview/how-it-works) and [its specs](https://m3.material.io/styles/motion/overview/specs)        | It fits: movement may pass its target, fades may not. It differs: one spring for both platforms, not Compose's tokens.                                                                            |
| [WCAG 2.2: Contrast (Minimum)](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html)                                                            | It fits: 3 to 1 for the name as large text, 4.5 to 1 for the tagline, against the moving background.                                                                                              |
| [WCAG 2.2: Pause, Stop, Hide](https://www.w3.org/WAI/WCAG22/Understanding/pause-stop-hide.html)                                                              | Motion that starts by itself and lasts longer than five seconds beside other content needs a way to stop it. The page has no control of its own: the system's reduced motion setting is that way. |

The motion advice this app follows for new components warns of backgrounds that move across the whole window, of
loops that never end and of motion without a cause. The background is here on purpose: it is the content of this
issue, it is the one effect that lasts, it comes from the subject, a map of a crag, it thins out before the text, and
reduced motion stops it. Everything else moves once and has a cause: the landing continues the splash, the light and
the wave answer the landing, and the texts follow the wave.

That advice also adds a bounce only where a gesture carried momentum. The landing has none behind it. It passes its
place for the physical feel that Apple's talk names, as the one exception this page makes.

## Compared with the PWA

The counterpart is the installed web app's welcome choice, `.welcome-fork` in
`apps/web/src/routes/(landing)/auth/(tabs)/signin/+page.svelte`: the logo at 76 px above the name at 34 px, the
tagline in a muted colour, the two buttons and the terms line. On a phone it stands on a plain ground. From 860 px of
width the brand panel of `(landing)/auth/+layout.svelte` stands beside it, with four still contour lines. Both apps
use the same messages for it (`landing_tagline`, `auth_createAccount`, `auth_welcomeSignIn`, `auth_termsAgree`). The
native page differs on purpose: the rings, the entrance, the logo at 132 dp where the window has the room, and the
tagline in the primary colour. The notice of an ended session is the native page's own, as it is today: the web app
says it in a toast. The web page stays as it is.

## Reuse, reads and writes

- Reused as they are: `ActionButton`, `TermsLine`, `useTheme`, `windowSize`, `useReducedMotion`, `APP_NAME`,
  `termsAgree` and the messages. The story harness of `src/auth/story.harness.ts` serves the new stories.
- `WelcomeScreen.tsx` and its stories move to `src/auth/screens/welcome/`, because `src/auth/screens/` holds seven
  modules already. The new folder holds six: the page, `Backdrop`, `rings`, `timeline`, `useClock` and `place`.
  `Backdrop` is a part of the page and is shown through the page's stories. `src/logo/` holds three: the shapes, the
  light and the component.
- `SignedOutRoot` of `src/auth/signedOut/RootContext.ts` gains one field, `opensApp` (decision 7).
- Reads: the window's size, the safe area, the page's own layout, the appearance, reduced motion and whether the route
  is in front. No synced stream and no server read.
- Writes: none. No mutator, no remote function, no storage, no schema change.
- No new message. No new native module.

## Risks / Trade-offs

- A Skia canvas may draw its first frame after the views around it. Task 1.1 found both canvases in the same frame as
  the views for a mount inside the running app. The app's first frame after its start was not measured there. → The
  canvases mount with the page and have the frames of the wait to draw before anything shows in them. Task 6.2 steps
  through a recording of a start: a canvas that is late all the same shows as a logo whose first frame is further than
  a point into its path.
- The canvas and the views can be one frame apart: in 25 of 737 refreshes in task 1.1. → Nothing here needs them
  closer. The rings are thin lines around the logo's resting place, which does not move during the landing, and the
  scroll offset stayed in step.
- The wave is tuned on a phone. On a tablet its front runs farther in the same time, so it is faster there. →
  Looked at in task 6.4.
- The contrast test draws moments, not every moment, and uses Material's baseline surface for Android, while the
  device derives its own from the violet. → The measured worst case is a third above the bound on the baseline
  surface, and task 6.3 looks at the phone.
- Until the page's code knows its layout, the page shows its plain ground and nothing else. Tasks 6.2 and 6.3
  measured that wait on a page that showed its block meanwhile: up to 42 ms on the iPhone simulator, and on the
  Android phone 133 and 142 ms at the app's start, served without development mode, and 32 to 65 ms inside the
  running app. Up to 100 ms reads as at once. The phone's start was above that, so the wait went back to decision 6,
  and the page shows as a whole. → The splash pull request keeps the splash until the page knows its layout, so the
  app's start shows no plain ground of the page's own. Inside the running app the wait stays below the 100 ms.
- A change of the text size or of the window while the page shows is not covered by the wait. → It is laid out as on
  every page, in up to two steps. Task 6.3 recorded a change of the language and a change of the text size on the
  phone and read them frame by frame.
- On Android a view that is transparent still takes touches, and on iOS it does not. So on the phone a press where a
  button is about to show can open that button's page a few frames before it shows, at most the 142 ms that were
  measured at the app's start. This is read from the platforms' code and not driven on the phone. → It opens what
  the person pressed for. Nothing guards it.
- A button that never reports a height would leave the page empty. → Such a button is not shown either, and both
  buttons are one component, so that page has no way in with or without the wait. No timer guards it.
- The clock stops in the background only because the system stops the frames. → Checked on both platforms in 6.1
  and 6.3 by comparing the picture before leaving and after coming back.
- A person who is sensitive to motion and has not turned reduced motion on sees a background that never stops. → It
  is slow and faint, and the page is one that people leave within seconds.
- The dev dependency changes `apps/native/package.json`, so the pull request runs the Android debug build in CI.

## For the later pull requests

- Splash: it may hide only once the page knows its layout and its canvases have drawn, and the clock begins
  when the splash is gone, so that the frames of the plain ground stay behind it. Task 1.1 measured the canvases
  for a mount inside the running app, so the splash change measures the app's first frames itself, on a Release build.
- Splash: its logo is 132 dp and stands in the middle of the window. In a low window the page's logo is 76 dp and
  starts its landing higher (decision 6), so the splash change decides how the two meet there.
- Touch: where the rock is pulled to and when it was knocked are no functions of the clock. The rings' summit, the
  front and the wake are uniforms already, so that change feeds them and adds no drawing.

## Open Questions

None.
