# Proposal

## Why

The native app's welcome page is a still logo, a name and two buttons on a plain ground. It is the first thing a new
person sees, and it says nothing about what grnyte is. The chosen sketch of #1515 gives it a moving picture of a
crag: contour rings that grow outward from the logo as on a map, and an entrance in which the logo lands, the light
comes up on the rock's faces and the land answers with a wave.

## What Changes

In scope, as one pull request for one screen. The files under Impact are all of it, fewer than twenty beside tests,
stories and docs:

- Behind the page, contour rings grow outward from the logo. Every fifth ring is heavier, as on a map. They thin out
  towards the buttons, which stand on the plain ground with the notice and the terms line.
- When the app opens on the welcome page, the logo starts in the middle of the window, where the splash logo will
  stand, moves to its place and passes it once. When it first reaches its place, a wave runs outward from under it and
  leaves the rings in its wake. The logo's faces brighten in turn, then the name and the tagline rise. The page shows
  as a whole as soon as its code knows its layout, a few frames after it mounts, and the buttons are there and usable
  from the frame in which the entrance begins. On a phone on its side the logo starts higher, clear of them.
- The entrance plays only then. Back from sign-in, after a sign-out, after a session that ended by itself and after a
  language change the page stands at rest.
- After the entrance only the rings move. Behind another page and in the background they hold, and go on from there
  afterwards.
- With the system's reduced motion setting the page shows its resting state with still rings.
- The logo is drawn from its six shapes instead of a picture, at 132 dp, and at today's 76 dp in a low window. With
  the name and the tagline it rests where the page's layout puts it, as today: in the middle of the room above the
  buttons, and at the top where room is short. When the page appears, nothing of it shows before that layout is
  final, the buttons, the notice and the terms line included. So nothing moves a second time when the buttons take
  their height, and no part of the page stands alone.
- The tagline takes the primary text colour, which gives it the contrast that text of its size needs.
- `apps/native/AGENTS.md` names the one exception this page makes: a spring that passes its target.

Out of scope:

- Pulling and knocking the rock: a drag that moves it together with the rings' summit, and a tap that sends the
  light over the faces and one wave outward once more. It is the next pull request of #1515, with a change of its
  own. Until then the rock does not answer a touch.
- The splash image and the short takeover on a signed-in start. They are a later pull request of #1515, because
  they need a native build and a check on a Release build. Until then the logo appears in the middle of the window
  with no splash before it.
- What was sketched for #1515 and left out: a band of light that crosses the logo, a logo that floats, lights that
  wander behind it, a glow under it, faces that are lit by the tilt of the phone, rings in the grade colours, and a
  route line drawn up the rock.
- An animated splash icon on Android.
- Any change to the buttons, the terms line and the notice of an ended session beyond the frame in which they first
  show, and any change to the sign-in pages or their order.
- Any change to the web app's welcome choice. It keeps its logo as a picture on a plain ground.
- A layout in two columns for a phone on its side. The page scrolls there as it does today.

Client-breaking: none. No web route, remote function, mutator, synced table, `/api/app/v1` shape or manifest changes,
and no native code: the app's builds already contain Skia and Reanimated.

## Capabilities

### New Capabilities

- `auth/native-welcome-page`: what the native app's welcome page shows around its two buttons, when its entrance
  plays, what moves while it is in front, and what it guarantees for reduced motion, readable text and screen readers.

### Modified Capabilities

None. `auth/native-sign-in-pages` keeps the welcome choice as the first page without a back.

## Impact

- `apps/native/src/auth/screens/WelcomeScreen.tsx` and its stories move to a folder of their own,
  `apps/native/src/auth/screens/welcome/`, which also takes the rings as a shader, the backdrop, the timeline, the
  clock, and the logo's size with the start of its landing. `apps/native/src/app/signed-out/index.tsx` holds the
  page's clock, and tells it whether the page is in front and whether it opens the app.
  `apps/native/src/app/_layout.tsx` knows whether something else was shown first, and `SignedOutRoot` in
  `apps/native/src/auth/signedOut/RootContext.ts` carries that to the route.
- New: `apps/native/src/logo/` (the logo's shapes, the light on its faces, the component) and
  `apps/native/src/theme/brandArt.ts` (the logo's fills and the colours of the rings and of the wave's bright lines).
- `apps/native/src/loading/reducedMotion.ts`: answers what the system said at the app's start until its own first
  answer arrives, so that a page's first frame already knows.
- `apps/native/package.json`: `canvaskit-wasm` as a dev dependency, at the version Skia itself depends on, so that a
  Node test can compile and draw the shader. `package-lock.json` gains that one entry. The Android debug build runs on
  the pull request because of it.
- `.fallowrc.jsonc`: `apps/native/src/logo/Logo.tsx` joins the native components that are checked through their
  stories, if `lint:health` names it. The page's folder is in that list already.
- No message is added: the page keeps its texts.
