# Plan review

Status: clean (2026-12-26)

## Rounds

- Round 1, snapshot `c6d81e0d`: reader and grounding. 0 blockers, 1 major.

- Round 2, snapshot `c10b4835`: a fresh reader and grounding. P1 to P8 confirmed, 1 major on the fix of P2. Stopped there by
  convergence.

**What this proposes (reader, round 1).** Native forms show their title in the top bar on both systems, so it stays visible while the fields scroll. The body above the fields keeps only an optional second line, such as the route and its grade, or "Route not found". On Android, when `width / fontScale` falls below about 300, `FormScreen` moves the title back above the fields so the bar does not cut it. The ascent form gets a shorter title through one new message. `AscentScreen`'s states without fields go through `FormScreen`, so its `action` becomes optional.

**How the existing system works, per this plan (reader).** `FormBar` (one file per platform) sets the native stack's `headerTitle`, but leaves it empty unless `shown` is passed, which only the notes page does. `FormBody` always draws a required `title`, with an optional line under it, above the fields. `FormScreen` combines the two and runs `useFormCheck`, while `AscentScreen` builds its loading and not-found states from `FormBody` and `FormBar` directly. The sign-in pages use `FormBody` without a form bar.

**Claims (grounding).** No claim about the code or the libraries is contradicted or missing. Not checkable from source: the widths behind 300 (task 2.2). Not opened by the reviewer: Material's pages and Apple's page on modality. The Android title's size was left open in the plan and is 20 sp, medium.

## Findings

| #   | raised by         | where                     | severity   | claim                                                                                                                     | status     | reason                                                                   |
| --- | ----------------- | ------------------------- | ---------- | ------------------------------------------------------------------------------------------------------------------------- | ---------- | ------------------------------------------------------------------------ |
| P1  | reader, grounding | tasks 1.6, `x-paths`      | major      | The design of `add-native-app` keeps the opposite decision                                                                | fixed      | Task 1.6 and `x-paths` name it                                           |
| P2  | reader, grounding | design, tasks 1.3         | apply-note | An optional `action` in `useFormCheck` breaks the typecheck of the sign-in pages                                          | fixed      | `FormScreen` keeps its action; `AscentScreen` keeps using bar and body   |
| P3  | reader            | design, the rule          | apply-note | The number fits one title and one action only                                                                             | fixed      | `AGENTS.md` gets the length it assumes                                   |
| P4  | reader            | tasks 2.1                 | apply-note | No form has a word as its action on iOS                                                                                   | fixed      | A local edit for the check                                               |
| P5  | reader            | proposal                  | apply-note | An earlier decision is reversed without saying who approved it                                                            | fixed      | Design, first decision                                                   |
| P6  | reader            | spec                      | apply-note | The requirement also covers the sign-in pages                                                                             | fixed      | "opens as a modal"                                                       |
| P7  | grounding         | design, the Android title | apply-note | The title is 20 sp and medium by default                                                                                  | fixed      | 22 sp and regular are set                                                |
| P8  | grounding         | design                    | apply-note | The title touches the close button                                                                                        | fixed      | 12 dp, as the app's other bars                                           |
| P9  | reader, grounding | design, `AscentScreen`    | major      | At large text on Android the title jumps from the bar to the page on each opening, because only `FormScreen` has the rule | apply-note | `AscentScreen` goes through `FormScreen`; `useFormCheck` keeps its types |

**What this proposes (reader, round 2).** Every form that the native app opens as a modal shows its title in the top bar on iOS and Android, and the title stays there while the fields scroll. Above the fields only an optional line remains. On Android, when `width / fontScale` is below about 300, `FormScreen` puts the title above the fields and empties the bar through a new `titleBelow`. Pages without an action always keep the title in the bar. The ascent form gets the shorter name, and the written rule in `apps/native/AGENTS.md` and in the `add-native-app` design is reversed.

**How the existing system works, per this plan (reader, round 2).** `FormBar` sets the native stack's `headerTitle`, but leaves it empty unless `shown` is passed. `FormBody` draws a required title, plus an optional line, above the fields. `FormScreen` combines the two for a form with an action. `AscentScreen` uses the bar and the body directly for its states without fields, and the notes page has the bar only. The sign-in pages use the body without a form bar.
