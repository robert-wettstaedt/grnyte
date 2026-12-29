# Plan review

Status: clean (2026-12-29)

## Rounds

- Round 1: `06649bd4a7b73f7bf53f3592a45532c9d20b47c0`
- Round 2: `9c3154e066c23bde5e71b692dda4fa5c896a2424`
- Round 3: `00b26dc7339608e3f287bcdf636c046263fa08b6`, clean. Both paraphrases say what those of round 2 say, with the page under a sheet added.

## Paraphrases, round 1

**What this proposes.** After a display size (density) change, the running Android app should look as it does after a restart, without losing the open page, scroll position or form input. React Native's `Text.js` is patched to key its native view by density. `react-native-screens` is patched to build a new header toolbar when the density differs. Three dashed-border views and the `OldPlace` drawing get density keys. The broader workaround keys in the tab bar and `StillMap` go. The check is manual, on a phone, against a fresh start.

**How the existing system works, per this plan.** Android does not restart the activity on a density change, because `configChanges` lists it (#1421), so React and native views survive. Some native views keep pixel values from the old density: paragraphs whose attributed string compares equal, the one-time `Toolbar`, rounded dashed borders, and SVGs without a `viewBox`. Today only the tab items and the still-map overlay are remounted, through `key={scale}`. Most other things (icons, charts, plain texts) already adapt.

## Paraphrases, round 2

**What this proposes.** When Android's display size (density) changes while the app runs, everything on screen should look as it does after a restart, and the open page, scroll position and form input should stay. JavaScript patches key each text's and drawing's native view by the density. A native patch of react-native-screens builds the header bar anew, and the hidden views that pre-measure a new page's header; a screen that was detached passes the change on when it is attached again. Three dashed-border views get a density key, and the workaround keys on the tab bar, still maps and map credit go. The check is by hand on a phone, plus an iPhone simulator pass and a measured mount cost of at most 5 %.

**How the existing system works, per this plan.** Android does not restart the activity on a density change, because `density` is in `configChanges` (#1421). Several native views keep pixels from the old density: paragraphs whose attributed string compares equal, the header's `Toolbar`, react-native-svg views, round dashed borders. A `viewBox` hides the svg fault only while all views of the drawing are equally old. Screens below the open one are detached, so their Compose parts never hear of the change.

## Claims

Checked at round 1. Contradicted: "a `viewBox` cancels the density out" (#P1), "`BaseMap`'s keys are for MapLibre" (#P2), "state inside a text stays" (#P3), "the three keyed views hold no state" (#P4), "`patch-package` fails the install" (#P5). All other claims about the code hold.

## Findings

| #   | raised by         | file:line                     | severity   | claim                                                                    | status     | reason/evidence                                                              |
| --- | ----------------- | ----------------------------- | ---------- | ------------------------------------------------------------------------ | ---------- | ---------------------------------------------------------------------------- |
| P1  | grounding         | design.md, cause 4            | blocker    | A drawing with a `viewBox` that changes after the density did mixes both | fixed      | `Svg.tsx` is patched, which covers every drawing                             |
| P2  | grounding         | proposal.md, non-goals        | blocker    | `BaseMap` has a second key, for the credit's text                        | fixed      | task 2.1 takes it out                                                        |
| P3  | grounding, reader | design.md, Texts              | blocker    | State inside a text does not stay                                        | fixed      | reworded                                                                     |
| P4  | reader, grounding | design.md, options            | blocker    | `PushSetup` holds `busy` in the keyed view                               | fixed      | named and accepted under "Dashed borders"                                    |
| P5  | grounding         | design.md, Tests              | blocker    | `patch-package` fails only on CI                                         | fixed      | reworded                                                                     |
| P6  | grounding         | tasks.md 1.2                  | major      | `ScreenDummyLayoutHelper` keeps an old toolbar                           | fixed      | task 1.4, and a page opened after the change in 3.1                          |
| P7  | reader, grounding | tasks.md 3.2                  | major      | The cost has no limit and comes too late                                 | fixed      | limit and way out in the design, now task 1.3                                |
| P8  | reader            | tasks.md 3.1                  | major      | The check leaves out states, a foldable and iOS                          | fixed      | 3.1 names the states and why the phone stands in for a foldable; 3.2 is iOS  |
| P9  | reader, grounding | design.md, Header bar         | apply-note | Buttons must leave the old bar, insets must be read again                | fixed      | said in "Header bar"                                                         |
| P10 | reader            | proposal.md, non-goals        | apply-note | No issue records the removal with 0.89                                   | fixed      | task 3.4                                                                     |
| P11 | grounding         | design.md, Motion             | apply-note | `MoreRow`'s text fades                                                   | fixed      | in the motion table                                                          |
| P12 | grounding         | tasks.md 3.1                  | apply-note | Text inputs are not mentioned                                            | fixed      | in 3.1                                                                       |
| P13 | grounding         | tasks.md 3.4                  | apply-note | Web sizes of the config rule are left out                                | rejected   | they are web sizes; 3.1 and 3.2 are the native stand-in, as the finding says |
| P14 | reader, grounding | design.md, Texts and drawings | blocker    | `MarkedLine` holds more state than its fade (reopens P3, P11)            | fixed      | named, and accepted in the motion table                                      |
| P15 | reader            | design.md, Header bar         | major      | A visible page under a form sheet is not on top and keeps its old bar    | fixed      | `onUpdate` goes on with an old bar; scenario and check added                 |
| P16 | reader            | design.md, Texts and drawings | apply-note | `Svg` is a class and cannot call a hook                                  | fixed      | said in the design                                                           |
| P17 | reader            | design.md, limit              | apply-note | The way out is not measured, runs are not named                          | fixed      | ten starts, measured again                                                   |
| P18 | reader            | tasks.md, section 3           | apply-note | `issues:followup` and `/grnyte-verify-native` are not named              | fixed      | both named                                                                   |
| P19 | grounding         | design.md, Pages below        | apply-note | The reason for nested screens is not right                               | fixed      | reworded                                                                     |
| P20 | grounding         | tasks.md 3.1                  | nit        | `DrawRow` has no story of its own                                        | fixed      | `Undrawn` named                                                              |
| P21 | grounding         | design.md, Header bar         | apply-note | A new bar under a sheet is open to TalkBack and the keyboard             | apply-note | note under task 1.4                                                          |
