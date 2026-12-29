# Plan review

Status: clean (2026-12-29)

## Rounds

### Round 1, snapshot 2278ec3de: not clean

**What this proposes** (reader): On iOS, the stack tells `back` which visit the system swiped away, by its `id`, and only that visit is dropped. A place opened in the meantime stays in the history, its page comes in and the map marks it. Without an `id`, `back` drops the newest visit as today, for Android's back key and VoiceOver's escape. If the dropped visit is not the newest, the camera stays. An unknown `id` changes nothing.

**How the existing system works, per this plan** (reader): The open places are a list of visits, newest last, and `back` always drops the newest. On iOS each visit is a react-native-screens screen. The system pops one by itself on a swipe and reports it afterwards with `onDismissed`, without saying which one. Stack changes are held back until a running pop ends. A place opened in that time is therefore already in the history but not on screen, and the late report drops it instead of the swiped one. Android shows only the newest visit on one page and has no such dismissal.

**Claims** (grounding): 18 claims about existing code checked, all hold.

### Round 2, snapshot 24199113a: clean

**What this proposes** (reader): On iOS, the sheet's stack tells `back` the `id` of the visit the system swiped away, and only that visit is dropped. A place whose marker was tapped just before or during the swipe stays in the history: its page comes in and the map marks it. If the dropped visit is not the newest, the pending camera request (`move`) is kept. An unknown `id` changes nothing. Without an `id`, `back` drops the newest visit as today, for Android's back key and VoiceOver's escape.

**How the existing system works, per this plan** (reader): Open places are a list of visits, newest last, and `back` always drops the newest. On iOS each visit is a react-native-screens screen. The system pops one by itself on a swipe and reports it afterwards through `onDismissed`, without saying which one. Stack changes are held back while a pop runs, so a newly opened place can be in the history before its page is on screen, and the late report then drops it. The fault shows when the swipe starts about 0.1 to 0.25 s after the marker tap. Android shows only the newest visit on one page and has no such dismissal.

**Claims** (grounding): 4 claims in the diff checked, all hold. After the round `/principle-subtract-before-you-add` found nothing to remove, and `/tdd` keeps 2.1 as the test that comes first.

## Findings

| #   | Raised by         | Where                    | Severity   | Claim                                                                        | Status     | Reason                                                                                     |
| --- | ----------------- | ------------------------ | ---------- | ---------------------------------------------------------------------------- | ---------- | ------------------------------------------------------------------------------------------ |
| #P1 | reader, grounding | native-screens/spec.md:6 | major      | The scenario has the order that already works: the fault needs the tap first | fixed      | Requirement, scenario and 3.1 have the tap first, with the timings                         |
| #P2 | grounding, reader | tasks.md 2.2             | major      | Nothing checks that VoiceOver's escape calls `back` without its event        | fixed      | Named in 2.2, because the simulator has no VoiceOver                                       |
| #P3 | grounding, reader | tasks.md 2.1             | apply-note | "Leaves the camera" does not say that `move` is kept                         | fixed      | The design and 2.1 say so                                                                  |
| #P4 | reader            | tasks.md 3.2             | apply-note | The panel is not driven                                                      | fixed      | Once on an iPad, if one is free                                                            |
| #P5 | reader            | design.md:10             | apply-note | Two bullets read as if they named opposite orders                            | apply-note | Under 3.1: the tap comes first, and its page is not in the stack yet when the swipe starts |
