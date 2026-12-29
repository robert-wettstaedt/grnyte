# Plan review

Status: clean (2026-12-29)

Round 1: `48c2405cc`, not clean: #P1 to #P10.
Round 2: `dc62883f9`: #P1 to #P10 confirmed. The one major sits on a fix of round 1 and is a matter of wording, fixed in the text, so the review ends: #P11 and #P12.

## Paraphrase, round 1

**What this proposes.** The map search now builds up to 50 result rows in one go, which delays the first rows and drops frames while typing. `ResultList` would first build as many rows as fill the window (window height / 60, rounded up). It then adds four rows every 32 ms up to 50, and stops while a newer answer is awaited. The timer moves out of `useBuildUp` into a shared `loading/useSteps.ts`. A results list that was scrolled and is gone back to gets all its rows at once.

**How the existing system works, per this plan.** `useResults` searches the device's database live. `query` is the text the shown results answer, and `pending` says the field already holds another text. `SearchList` draws `ResultList` in the `ScrollView` of `SearchCover` while typing, and as the head of `PlaceList` after the Search key. `scrolls` holds, per visit, where a list was left, and `useKeptScroll` sends the list back there on each content change until the reader moves it. `useBuildUp` already adds a place's rows in timed steps and starts anew with each visit.

## Paraphrase, round 2

**What this proposes.** The map search currently builds up to 50 result rows at once. The change builds only enough rows to fill the window, then adds four every 32 ms and reaches all of them at the tenth step. It stops adding while a newer text is awaited, starts anew for each new answer text, and skips the steps for a list that was left scrolled. The timer comes out of `useBuildUp` into a shared `useBuildSteps`.

**How the existing system works, per this plan.** `useResults` reads live results from the device's database, and `ResultList` draws them all, at most 50. `SearchList` wraps it, both in `SearchCover`'s `ScrollView` while someone types and as the head of `PlaceList` in `PlacePage` after the Search key. A place's list already grows in timed steps through `useBuildUp`, per visit id. `scrolls` keeps where each visit's list was left, and `useKeptScroll` restores it.

## Claims

Checked at `48c2405cc`: all hold.

## Findings

| #    | raised by         | file                   | severity   | claim                                                                                                 | status | reason                                                                                                       |
| ---- | ----------------- | ---------------------- | ---------- | ----------------------------------------------------------------------------------------------------- | ------ | ------------------------------------------------------------------------------------------------------------ |
| #P1  | reader, grounding | `design.md`            | major      | A turned device loses rows of a finished list, and the timer may not stop                             | fixed  | The last step is a constant and means all rows; test and recording added                                     |
| #P2  | reader, grounding | `spec.md`              | major      | Spec gives every list gone back to all rows, the design only a scrolled one                           | fixed  | The spec names the scrolled one                                                                              |
| #P3  | reader            | `spec.md`              | major      | The time to the first results does grow with the matches, by reading and sorting                      | fixed  | It counts from the answer; the goal names a quick search                                                     |
| #P4  | reader            | `tasks.md`             | major      | Nothing shows that `pending` stops the steps                                                          | fixed  | A story that is seen to fail                                                                                 |
| #P5  | reader            | `design.md`            | apply-note | The goal of 300 ms does not fit 15 first rows                                                         | fixed  | 340 ms, stop rule 400 ms, one full answer after another is measured                                          |
| #P6  | reader            | `design.md`            | apply-note | Card and panel can hold both lists at once                                                            | fixed  | Named as a risk, as today                                                                                    |
| #P7  | reader            | `design.md`            | apply-note | The last step of `ResultList` is not defined                                                          | fixed  | With #P1                                                                                                     |
| #P8  | reader            | `design.md`            | apply-note | `rowCount.ts` and `useStep` not named                                                                 | fixed  | Both named, the hook is now `useBuildSteps`                                                                  |
| #P9  | reader            | `design.md`            | apply-note | "Visit" is not defined                                                                                | fixed  | Defined in the context                                                                                       |
| #P10 | grounding         | `design.md`            | apply-note | The step and the window's height do not fit after a turn                                              | fixed  | Same as #P1                                                                                                  |
| #P11 | reader, grounding | `spec.md`, `design.md` | major      | A list that moves to another surface when turned or unfolded is built anew and does not keep its rows | fixed  | Sentence dropped from the spec, the design says what happens; nothing to see, the first rows fill the window |
| #P12 | reader            | `design.md`            | apply-note | During the first sync the steps run out before the rows come                                          | fixed  | Counts only while there are results                                                                          |
