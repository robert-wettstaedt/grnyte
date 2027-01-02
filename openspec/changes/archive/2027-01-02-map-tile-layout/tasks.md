# Tasks

## 1. The places in view first

- [x] 1.1 `Fading.box` and `inSight` in `fading/stages.ts`, tests first in `stages.test.ts`: in view only while it waits or fades, all at `done`, all without a box, the own box of a set that replaces a waiting one, the kept box when nothing in view changed. Check: each seen red.
- [x] 1.2 `MarkerLayers` builds the sources `hulls` and `points` from it, `sure` stays on every place. Check: type check, and the size of each source in the development build right after a filter and after the fade.
  - Apply note: hold the places in a `useMemo` that depends on places, box and waiting, not on `fading`, which changes again between `ready` and `moving`.

## 2. Check

- [x] 2.1 Measure the four steps at z11 and z6 in a release build on the phone, three runs each, before and after in the same session. The time from `done` until the whole region is laid out is measured too. Check: numbers in "Measured" in `design.md` and on #2018 and #1898, the goal there held. If it is missed, the plan is opened again ("Not built").
  - Apply note: the probe carries the same number while a set waits and at `done`, so the measuring build needs another one there. Compare the time with "within about a second" in the spec.
- [x] 2.2 Try `LAYOUT.every` at 25 ms in the same session, three runs (D2). Check: kept with at least 20 ms less, otherwise 50 stays, and the numbers are in `design.md`.
- [x] 2.3 Measure the save of an area's name in the same release build: the blocked JavaScript thread and the time until the answer is read. Check: numbers on #1665.
- [x] 2.4 `/grnyte-verify-native` for the map on Android and iPhone: filter, reset, search, a filter followed at once by a move and by a zoom out, three quick searches, opening a place during a fade, a name beside its marker at the edge of the view, dark mode and reduced motion, with a recording of each system. Check: no outdated marker, no blink, no stutter when the whole region follows, nothing missing two seconds after the last change, and how often a name at the edge shows only during a fade.
  - Apply note: what ran on which system, and what was left out, is in `design.md`, "What was checked where".
- [x] 2.5 `apps/native/.claude/rules/map.md` gets what this change learned. Check: one or two lines, true in the code.
- [x] 2.6 Prettier, ESLint, the native tests, the type check, `lint:unused`, `lint:duplication` and `lint:health` over the touched paths. No message changes, so no i18n task, and no web page to drive.

## Discovered

- [later] #1898 The time on a real iPhone is not measured. That issue stays open for it.
- [later] #2083 MapLibre warns about pictures it cannot remove after a filter.
