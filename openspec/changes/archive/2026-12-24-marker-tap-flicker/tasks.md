# Tasks

## 1. Keep the marker in the general layers

- [x] 1.1 In `features.test.ts`, change "the layers beside an open place": the outline and name layers leave the open
      place out through `othersIn`, and the marker and dot layers draw it, with and without a set fading in. Verify
      the new expectation fails against the current filter.
  - Apply note: the marker and dot expectations call the new function of 1.2, not `othersIn`; "keep their filter
    unless they would draw it" then expects `['label']`. Cover the branch that leaves out the fresh places of a turn.
  - Apply note: see it red with the expectation still on `othersIn`, then switch it to the new function; prove the
    fresh-turn branch by mutating it once. The fading layers' own filter is covered by the recording of 2.1 only.
- [x] 1.2 Add the steady filter of a marker or dot layer to `bands.ts` (the band, and not the fresh places of the
      turn that is fading in) and use it in `markerLayers`; drop the open place from the filter of the fading layers;
      remove `open` from `MarkerLook` and its call in `MarkerLayers.tsx`. Verify the tests of 1.1 pass.
  - Apply note: the comment "Every marker but the open one" goes; `Open.bands` and `openIn` lose `dot` and `marker`
    if nothing reads them any more.
- [x] 1.3 Take the open place for the ring, name and outline from the drawn set of places (`asDrawn` in
      `features.ts`, used by `openIn` and `MarkerLayers.tsx`), so that an area opened under a filter does not show
      its ring beside its plain marker. Verify the test "go by the place as it is drawn" fails without the lookup.

## 2. Check it

- [x] 2.1 Record a tap on a marker, on a dot and a close on an iOS simulator and step through the frames: the marker
      is in every frame. Verify the same for an area's marker at a zoom where it fades, and for a marker tapped
      while a new set of places fades in.
  - Apply note: a fade lasts 200 ms, so lengthen `FADE_MS` for the recording of the tap during a fade, confirm in the
    frames that the selection began mid-fade, and put it back.
  - Apply note: this is part of `/grnyte-verify-native`, both themes included: a marker has a shadow in dark mode
    only.
- [x] 2.2 Record the same on the Android phone, once, after the review.
- [x] 2.3 Run prettier, eslint, vitest in `apps/native`, the typecheck, `lint:unused`, `lint:duplication` and
      `lint:health` over the touched paths. The web map is untouched, so the 375x667 and 1280x800 drive does not
      apply.

## 3. Keep the name in view

- [x] 3.1 Keep the name under a marker until the open place's name is drawn, and the open place's name until the plain
      one is back (`useTrailing`, one name layer for each open place, the ring's unseen copy held back until then).
- [x] 3.2 Start the name of an open place without an outline where its plain name starts (`openLook`, also for the
      room the other names make), so that the two never show beside each other; hand over only there and only while the
      plain name is in full view (`keepsName`). Verify in a recording of a tap, a close and a switch, for blocks and for
      sectors.
