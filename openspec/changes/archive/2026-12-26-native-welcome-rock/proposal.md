# Proposal

## Why

The rock on the native app's welcome page lands and then stands there like a picture. The chosen sketch of #1515 has it
hang on a spring: a person can pull it and knock on it, and the ground answers. It is the playful part of the page,
and it moves only because somebody touches it.

## What Changes

In scope, as one pull request for one screen:

- A drag that begins on the logo moves it, and the rings' summit moves with it. The further it is pulled, the less it
  follows. It gives way a little while a finger is on it.
- Let go, it springs back to its place, passes it once as the landing does, and takes the finger's speed along. Caught
  on its way back, it goes on from where it is.
- A tap on the logo sends the light over the rock's faces once more and one wave outward from under it, which pushes
  the rings on by one ring. The phone gives one light haptic tick.
- With the system's reduced motion setting the logo still follows the finger, and returns without passing its place. A
  tap lights the faces and gives the tick, and no wave runs.
- The touches change nothing else: the buttons, the terms line and the entrance stay as they are.
- `apps/native/AGENTS.md` names the return as the second motion that passes its target.

### Non-goals

- The splash image and the short takeover on a signed-in start, with the checks of the page on a small iPhone and on a
  foldable. They are the next pull request of #1515.
- A hint that the rock can be touched. It is there to be found, and nothing on the page depends on it.
- A way to pull or knock with a screen reader. The logo stays decoration and no element (see the design, decision 7).
- What was sketched for #1515 and left out: faces lit by the phone's tilt, rings in the grade colours, a route line.
- The web app's welcome choice. Its logo stays a picture.
- The logo anywhere else in the app.

Client-breaking: none. No web route, remote function, mutator, synced table, `/api/app/v1` shape or manifest changes.
No native build is needed: the gesture handler, Reanimated and `expo-haptics` are in the app's builds. No new copy.

## Capabilities

### Modified Capabilities

- `auth/native-welcome-page`: gains what a drag and a tap on the logo do, and says what of its rules on readable text,
  the entrance, the page at rest, reduced motion and motion behind another page holds while a touch is answered.

## Impact

- `apps/native/src/auth/screens/welcome/`: `WelcomeScreen.tsx`, `Backdrop.tsx`, `rings.ts`, `timeline.ts`, and a new
  folder `rock/` with the pull's and the knocks' maths and the hook that holds the touches.
- `apps/native/src/logo/Logo.tsx`: takes the light that a knock sends.
- `apps/native/src/feedback/haptics.ts`: one more tap.
- `apps/native/AGENTS.md`.
- No entity module, route or table.
