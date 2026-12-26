# Design

## Context

The page is `apps/native/src/auth/screens/welcome/WelcomeScreen.tsx`. Its logo (`src/logo/Logo.tsx`) is a Skia canvas
of six shapes, and `Backdrop.tsx` draws the contour rings in one shader (`rings.ts`). Everything that moves by itself
is a function of one clock (`useClock.ts`, `timeline.ts`): the landing, the light on the faces, the wave that reveals
the rings and the rings' slow growth. The clock runs only while the page is in front and motion is not reduced. The
archived change `welcome-moving-background` holds the reasons.

A touch is no function of that clock: it comes when a person makes it. The rings' summit, the wave's front and the
strength of its bright lines are uniforms of the shader already.

The numbers below come from the sketch that was chosen on #1515.

## Goals / Non-Goals

**Goals:**

- The rock feels like a thing with weight: it answers in the frame of the touch, resists, and comes back.
- One implementation for both platforms, on the UI thread, with the maths in plain functions that Node tests.
- The page at rest costs what it costs today.

**Non-Goals:**

- Any drawing that is new. The knock's wave is the entrance's bright lines once more.
- Physics between the rock and the texts or the buttons.
- Everything the proposal lists as out of scope.

## Decisions

### 1. One hook holds the touches

`rock/useRock.ts` (new) holds what a touch changes and returns it with the gesture:

- `x`, `y`: how far the logo stands from its place, in dp, as it shows. Both are derived from where it was let go and
  the seconds since (decision 3).
- `press`: the logo's scale, 1 or 0.95.
- `glows`: how bright each of the five faces is from the last knocks, 1 where it has its own colour.
- `knocks`: the knocks of decision 4.
- `gesture`: `usePanGesture` and `useTapGesture` of `react-native-gesture-handler` in `useSimultaneousGestures`. The
  photo viewer (`src/media/viewer/page/ZoomView.tsx`) lets its tap and its drags compete, which does not fit here: this
  pan activates on the first move and would cancel most taps.

The page puts a `GestureDetector` around the view that lands today, adds `x`, `y` and `press` to that view's transform
after the landing's offset, and hands `x` and `y` to the backdrop. So a rock that is pulled during the entrance
follows the finger and lands at once. The page's outermost view becomes a `GestureHandlerRootView`, which the gestures
need and which on Android goes around the scroll view.

The pan has `minDistance: 0`, as `GradeThumb` has, so it activates on the first move and the scroll view does not take a
drag that begins on the logo. Its `onBegin` comes with the touch, before that, so the hook measures the finger's way from
there with `absoluteX` and `absoluteY`: the gesture's own translation lacks the first move. A finger that catches the rock
and lifts without moving never activates the pan, so the return and the release of `press` belong in `onFinalize`, which
always comes. The page scrolls from everywhere else: on a phone 375 dp wide the logo leaves about 120 dp on each side.

A rock that is pulled down passes over the name and the tagline and behind the block with the buttons. The view that
the page reads for the logo's box (`ref={slot}`) gets `zIndex: 1`. The view around logo, name and tagline gets
`isolation: 'isolate'`: without it React Native sorts the logo's box beside the block, and the rock would cover the
buttons and take their touches.

Alternative: the tap inferred in the pan from distance and time, as the sketch does it. The gesture handler has a tap
with both limits (`maxDistance: 8`, `maxDuration: 400`), so there is nothing to infer.

### 2. The pull

`rock/pull.ts` (new) holds two functions on a way in the plane, which both keep its direction:

- `follow(finger)` shortens the finger's way to the rock's: `d * 270 / (360 + 0.75 * d)`. 100 shows 62, 200 shows 106,
  and it never reaches 360.
- `pulledTo(place)` is its inverse: `360 * d / (270 - 0.75 * d)`. It takes 340 at most: a throw could carry the rock
  near the 360 at which it has no answer.

When the touch begins, the hook ends the return and keeps the pull that belongs to the place where the rock stands.
While the finger moves, the rock stands at `follow(that pull + the finger's way)`. So a rock that is caught in flight
does not jump.

Of the finger's velocity at the release only a share is the rock's: the hook takes the difference of `follow` over
one sixtieth of a second along the velocity, and gives it to the return. A gesture that is cancelled returns with no velocity.

### 3. The return

`returned(from, speed, time, reduced)` in `rock/pull.ts` is one axis of the landing's own spring, with a start and a
speed: `e^(-5.1 t) * (from * cos(6.8 t) + (speed + 5.1 * from) / 6.8 * sin(6.8 t))`, damping ratio 0.6. The two rates
are the landing's constants, exported from `timeline.ts`. With reduced motion it is
`e^(-8.5 t) * (from + 8.5 * from * t)`, which does not pass the place, and the speed is left out. From 2 s on both are 0.

The hook keeps where the rock was let go with its speed on both axes, and `since`, the seconds since then. `since` is one
linear `withTiming` to 2 with `ReduceMotion.Never`: Reanimated would otherwise jump, and the return shows where the rock
went. While a finger holds the rock, `since` is 0 and the kept place is the finger's. It does not run on the page's
clock, which stands with reduced motion.

Alternative: `withSpring` on each axis. Reanimated 4.8 drops a start speed that points away from the target, so a rock
that is thrown outward would stop dead at the release. The function also is one that Node can test.

`press` is a `withSpring` of its own with stiffness 320 and damping 22, and with reduced motion damping 36, also with
`ReduceMotion.Never`. It starts at the touch, in `onBegin`.

### 4. A knock's wave and push run on the page's clock

`rock/knocks.ts` (new) keeps `{ at, count, last, left }`: when the waves on their way left, how many knocks there were,
when the last one was, and how much of all pushes was still to come at that moment. All plain numbers on the clock.

- `knock(knocks, now)` returns the next value. It drops the waves that have run out, adds one unless three are on
  their way, and adds a ring distance to what is left.
- `pushed(knocks, now) = count * GAP - left * e^(-(now - last) / 0.45)`: how far the levels have sunk through knocks.
  Exponentials of one rate add up to one, so any number of knocks is one number, exactly.

`ringUniforms` adds `pushed` to `sunk`, and hands the shader four fronts and four strengths in place of one: the
entrance's wave and three for knocks, as `float4`. The shader works the bright band out for all four at once and
takes the strongest. Only the entrance's front decides where rings show, so a knock reveals nothing.

`front` and `wake` in `timeline.ts` take the seconds since their wave left, in place of the page's time, so both kinds
of wave use them. The landing's callers subtract `WAVE`.

A knock before `WAVE` sends no wave and no push, so the ground stays plain until the landing's wave. With reduced
motion the clock stands, and a knock sends none either. When reduced motion is turned on the clock goes back to
`SETTLED`, so the knocks are cleared then: otherwise an old one would run again when the clock gets there.

Because they run on the clock, a wave that is on its way when sign in opens holds there and goes on afterwards.

The hook lives in the page, which the language keys, and the clock lives above it. So a change of the language drops the
knocks: a wave on its way is gone, and the heavy ring may be another one than before, and what was left of a push is lost. The main spec's sentence on the heavy ring is about its growth, not about a page that mounts anew.
The page mounts anew at that moment anyway, so nothing is moved up for it.

Alternative: one `withTiming` per wave. It would run on behind another page, and the rings' push with it.

### 5. A knock's light is five animations

Each of `glows` runs `withDelay(50 ms * face, withSequence(withTiming(2.2, 120 ms), withTiming(1, 700 ms)))`, eased
out, with `ReduceMotion.Never`: a change of brightness, not of place, and the only answer that a tap shows with
reduced motion. It cannot run on the clock, which stands then. Each starts from the brightness the face has, so
quick taps never darken it with a jump.

`Logo` takes `glows` and shows the brighter of the entrance's light and the knock's. At rest neither changes, so the
logo's canvas draws nothing.

### 6. The haptic

`knocked` in `src/feedback/haptics.ts`: the module's light tap, with `AndroidHaptics.Context_Click`. It is called when
the tap is recognised, in the frame in which the light starts. Pulling and letting go give none.

### 7. Screen readers

The logo stays no element. Its touches change nothing a person needs, and an element without a purpose would stand
before the heading. The gesture detector adds no role and no label. Task 5.2 reads both trees.

## Effort and deviation

Effort: 0 is a line, 1 under an hour, 2 a few hours, 3 most of a day. Deviation: 0 is the platform's own, 1 is custom
work that is small or moves the way the guidelines describe, 2 is outside the guidelines once and for a moment, 3 is
the same but lasting.

| Part                                 | Effort | Deviation | Why                                                                                                                                                                                                                                                                        | Closer to the platforms (effort, deviation)    |
| ------------------------------------ | ------ | --------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------- |
| The rock follows the finger          | 2      | 1         | A picture that can be pulled is no control of either system. It answers at once and resists, as both describe for something that is held at its place. It follows three quarters of the way from the start, where a thing that is dragged somewhere follows the whole way. | No drag (0, 0).                                |
| It springs back and passes its place | 1      | 1         | Apple adds bounce where a gesture carried momentum, and Material's movement may pass its target.                                                                                                                                                                           | The app's own spring, which never does (1, 0). |
| The light on the faces               | 1      | 1         | Feedback to a tap, inside the logo.                                                                                                                                                                                                                                        | Opacity on press, as a button (0, 0).          |
| The wave                             | 2      | 2         | A tap on a small thing moves something across the window. It is over in 1.2 s, and only a tap causes it.                                                                                                                                                                   | The light and the tick alone (1, 1).           |
| The haptic tick                      | 0      | 0         | Expo's own call, one per tap, together with what is seen.                                                                                                                                                                                                                  | None needed.                                   |

Nothing a person needs to operate departs from the platforms.

## What moves

| Change                               | Motion                                                                                                                  |
| ------------------------------------ | ----------------------------------------------------------------------------------------------------------------------- |
| A finger touches the logo            | It shrinks to 0.95 on a quick spring.                                                                                   |
| The finger moves                     | The logo and the rings' summit follow in the same frame. Where the rings begin to thin out stays with the logo's place. |
| The finger lets go                   | Both return on one spring, pass the place (by about a tenth without a throw), and rest.                                 |
| A tap                                | The faces brighten in turn, a wave runs outward, the rings rush on by one and slow down.                                |
| A touch in the entrance              | The same, on top of the landing. Before the landing arrives a tap sends no wave.                                        |
| A button is pressed after a tap      | The system's transition. The wave holds, the light and the return end within two seconds.                               |
| The page scrolls or the window turns | The rock's offset is kept from its place, which moves with the layout.                                                  |
| Reduced motion                       | The logo follows the finger and returns without passing its place. A tap lights the faces. No wave, no push.            |
| Sound and haptics                    | One light tick for a tap. No sound.                                                                                     |

## Guidelines

| Page                                                                                                            | Where this design differs                                                                                               |
| --------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------- |
| [Apple: Animate with springs (WWDC23)](https://developer.apple.com/videos/play/wwdc2023/10158/)                 | It fits: the return continues the finger's velocity in every direction, and bounce follows a gesture.                   |
| [Apple: Playing haptics](https://developer.apple.com/design/human-interface-guidelines/playing-haptics)         | It fits: one short haptic whose cause is plain, together with what is seen.                                             |
| [Android: Haptics design principles](https://developer.android.com/develop/ui/views/haptics/haptics-principles) | It fits: a predefined effect of the system, not a vibration of our own.                                                 |
| [Apple: Motion](https://developer.apple.com/design/human-interface-guidelines/motion)                           | It fits better than the page did so far: this motion is feedback. It differs in the wave, which is larger than the tap. |

## Compared with the PWA

The web app's welcome choice shows the logo as a still picture. It stays so.

## Reuse, reads and writes

- `usePanGesture` with the finger's place from `onBegin`, as in `GradeThumb`; the landing's spring constants in `timeline.ts`; `useReducedMotion` of
  `src/loading/reducedMotion.ts`; the `tap` helper of `src/feedback/haptics.ts`; `lit` of `src/logo/light.ts`.
- `src/ui/motion/useSpring.ts` is not used: it follows a target that React holds and never passes it.
- `resisted` of `src/media/viewer/page/drag.ts` is not used: it takes a step at a time, and a pull that is caught in
  flight needs an inverse.
- No synced stream, no server read, no mutator, no schema change.

Every new input has a rest value until the page passes the real one: `Backdrop.tsx` hands `ringUniforms` a rock at its
place and no knocks in task 2.1, and `glows` is optional in `Logo`.

What goes before anything is added: `front` and `wake` lose their own subtraction of `WAVE`, and the uniforms `front`
and `wake` go, replaced by `fronts` and `wakes`.

## Risks / Trade-offs

- The canvas and the views can be a frame apart, so while the rock is pulled fast the rings' summit may trail it by a
  frame. → A frame at that moment is a few dp of thin lines behind a moving logo. Task 5.1 reads recordings frame by frame.
- A drag on the logo does not scroll the page. At the largest text and on a phone on its side people scroll. → On a phone the logo covers about a third of the width. Task 5.1 drives both.
- While a wave passes behind the texts or the rock is held near them, their contrast is lower than the page's bound.
  → Only while a person does it, and the spec says so.
- Skia draws while somebody drags. → The shader draws every frame today already. The logo's canvas moves as a view and
  is not drawn again.
- The React Compiler lifts a helper out of a gesture's worklet, which then crashes on the device and in no Node test.
  → Helpers are module-level functions that start with `'worklet'`, and no worklet of a module calls another one
  declared after it.

## Open Questions

None.
