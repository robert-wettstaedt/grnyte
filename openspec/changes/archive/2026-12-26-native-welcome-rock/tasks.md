# Tasks

Tests come first in each group: the test is written, seen red, and then the code follows. Every number a test expects
is a literal from the design or the sketch, not the code's own formula.

## 1. The maths

- [x] 1.1 `src/auth/screens/welcome/rock/pull.ts` (new). Test first: 0 shows 0, 100 shows 62.07 and 200 shows 105.88;
      `pulledTo` undoes `follow` and stays finite at 360 and beyond; `follow` keeps the direction and never comes nearer
      when the finger goes further; `returned` begins at the place and with the speed it is given, also when that points
      outward; let go at 62 without speed it passes the place once by 5.9 and is within 0.6 of it from 0.74 s; with
      reduced motion it never passes it; at 2 s it is 0. `DECAY` and `SWING` in `timeline.ts` are exported for it.
- [x] 1.2 `src/auth/screens/welcome/timeline.ts` (edit): `front` and `wake` take the seconds since their wave left.
      First change their tests and see them red, then the two functions and their callers in `rings.ts`.
- [x] 1.3 `src/auth/screens/welcome/rock/knocks.ts` (new). Test first: no knock pushes nothing; one knock has pushed
      nothing at its moment, 0.164 after 0.45 s and 0.26 after 5 s; five knocks within a second push by 1.3 in the end;
      the push never jumps or falls at a knock; a wave is dropped after 1.2 s, and a fourth is not added while three run.

## 2. The rings

- [x] 2.1 `src/auth/screens/welcome/rings.ts` and its caller `Backdrop.tsx` (edit): `fronts` and `wakes` as `float4`, the push, and the summit at the
      rock. Tests first, drawn in Node: a knock's bright lines lie only in the band behind its front; no ring shows
      beyond the entrance's front because of a knock; two waves show both bands; a pulled rock moves the summit and
      leaves the fade where it was; without a touch each picture is the one of today, byte for byte, against pictures
      taken from the code before this edit.

## 3. The logo

- [x] 3.1 `src/logo/Logo.tsx` (edit): takes `glows`, optional, and shows the brighter light. `Logo.stories.tsx` first: a story with
      the second face lit by a knock.

## 4. The touches

- [x] 4.1 `src/feedback/haptics.ts` (edit): `knocked`. Verify: the type check, and felt by hand in 5.3.
- [x] 4.2 `src/auth/screens/welcome/rock/useRock.ts` (new): design decisions 1 to 5. Verify: the type check and a first
      drive on the iPhone simulator, one pull and one tap. - Apply note: `maxPointers: 1`, since `absoluteX` is the middle of all fingers and a second one would make the rock
      jump. - Apply note: only the event of `onDeactivate` has the velocity. It is kept there and used in `onFinalize`.
- [x] 4.3 `src/auth/screens/welcome/WelcomeScreen.tsx` and `Backdrop.tsx` (edit): the detector, the transform, the
      stacking and the root view. `Backdrop.stories.tsx` (new) passes given values: the summit of a rock pulled aside,
      and a knock's wave on its way. `WelcomeScreen` gets no prop for them.
- [x] 4.4 A first recording from the iPhone simulator goes to the maintainer, and one from the Android phone when it is
      free. The checks below that do not depend on the look go on meanwhile.
- [x] 4.5 `apps/native/AGENTS.md` (edit): the line on `src/ui/motion/` names the rock's return beside the
      landing and says that it also moves with reduced motion. The entry on `welcome/` names `rock/` and says what does
      not run on the clock: the pull, the press and a knock's light.

## 5. Checks

- [x] 5.1 iPhone simulator, from recordings read frame by frame: each scenario of the spec; the rock follows in the
      frame of the finger; a rock thrown outward goes on before it returns; the return passes
      its place once; a rock caught and let go without a move returns, and one caught far outside its place is caught; it
      shrinks under the finger; pulled down in a low window it passes behind the buttons, which still take their touches;
      five quick taps without a jump; a drag that starts on the
      logo and one beside it where the page scrolls, at the largest text and on the phone's side; sign in opened during
      a wave; the entrance and the resting page as before.
- [x] 5.2 The verification matrix of `/grnyte-verify-native`: dark, German, the largest text, landscape, reduced motion,
      the screen readers' trees, errors and warnings. Clean. A knock's wave holds under sign in and goes on
      afterwards. The first opening of sign in stops the page for about 0.35 s, the second does not: that is the building
      of the sign-in page.
- [x] 5.3 Android phone: the same drives, and the frames that come late, without development mode: 0 of 1082 at rest, 5 of
      1065 during touches.
- [x] 5.4 The sweep over the touched paths: prettier, eslint, the tests of `@grnyte/native`, the type check,
      `lint:unused`, `lint:duplication`, `lint:health`. The web app's sizes do not apply: nothing under `apps/web` changes.
- [x] 5.5 iPad simulator, upright and on its side, also with reduced motion: the pull, the throw, taps in the middle and at the
      edge, the wave to the far edges, and a turn while the rock is held. Clean. The buttons are too far away there for
      the rock to reach them.

Moved to the pull request's review: the haptic tick of a knock is felt by the maintainer's hand on a phone.

## Discovered

- [x] [blocks-PR] On Android a tap at the logo's edge, or in the entrance beside its middle, got no answer: the rock moved out
      from under the finger, and the tap was given up. Seen on the phone, fixed (`shouldCancelWhenOutside`), and driven
      again on the phone and the iPhone simulator.
- [x] [later] #1605 On an iPad the rings jump to their new place when the device is turned. Not from this change.

## Workflow follow-up

- Run `npm run issues:gate -- native-welcome-rock` before the pull request is marked ready for review.
- Archive the change before the pull request is marked ready, once every task is done or moved.
