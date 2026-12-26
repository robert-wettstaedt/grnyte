# Plan review

Status: clean (2026-12-26)

## Rounds

- Round 1, `f27d057511bbd7acc94f08b5f4895e717b7e36b5`: not clean.
- Round 2, `ebddea1f851ba9645e46a9dea1505254e32f9835`: grounding clean, reader not clean. Every fixed row of round 1 is confirmed.
- Round 3, `84545e98ad3aedd6728db2ecb9020ccb458796fc`: clean, apply notes only. #P14 to #P18 are confirmed.

## Paraphrases

Round 1, what this proposes: "A native `ReactionBar` for feed entries. It has one chip per emoji with a count and the reader's own chip marked, plus a button offering five fixed emoji. A tap gives, swaps or takes back the reader's one emoji. A hold lists who reacted, in a new `Bubble` (SwiftUI popover on iOS, Material menu popup on Android). Each climb gets its own bar. In a session, an unreacted climb shows the button only once it is open. Saving is left to #1577, and no screen uses the bar yet, so it is checked in Storybook inside `AscentEntry`."

Round 1, how the system works: "The shared `eventCard` already gives each row a `bar` (chips, `eventId`, `readonly` for the reader's own event). `view.bars` holds the bars no row speaks for. `chips.ts` supplies the chip data, the order of the five emoji, and `withOwnEmoji`. In the app, `AscentEntry` draws a `ClimbGroup` of `Climb`s. Each `Climb` stands in a `ToggleRow` whose outer `Pressable` opens it, and `opens` in `rules.ts` decides whether a tap shows more."

Round 2, what this proposes: "A native `ReactionBar` for feed entries: one chip per emoji with its count, the reader's own chip marked, and a button that offers five fixed emoji. A tap gives, swaps or takes back the reader's one emoji. Holding a chip lists who reacted; on the reader's own ascent the chips are read-only and a tap does the same. The five emoji and the names appear in a new `Bubble`, a Material menu popup on Android and a SwiftUI popover on iOS, or a sheet on the iPhone if the owner does not answer. Each climb gets its own bar. In a session, a climb nobody reacted to shows the button only once it is open. Saving is #1577 and no screen uses the bar yet, so it is checked in Storybook inside `AscentEntry`."

Round 2, how the system works: "The shared `eventCard` gives each row a `bar` (chips, `eventId`, `readonly` for the reader's own event) and puts bars no row speaks for in `view.bars`. `chips.ts` holds the chip data, the fixed five and `withOwnEmoji`. In the app, `AscentEntry` draws a `ClimbGroup` of `Climb`s. Each stands in a `ToggleRow` whose outer `Pressable` opens it, and `opens` in `rules.ts` says whether a tap shows more. `MoreMenu.android.tsx` already uses `DropdownMenuPopup`, and its two lessons are carried over."

Round 3, what this proposes: "A native `ReactionBar` for feed entries: one chip per emoji with its count, the reader's own chip marked, and a button that offers five fixed emoji. A tap gives, swaps or takes back the reader's one emoji. Holding a chip lists who reacted; on the reader's own ascent the chips are read-only and a tap does the same. The five and the names appear in a new `Bubble`: Material's menu popup on Android, and on iOS a popover, a small sheet or the system's menu, as the owner chooses (the sheet if there is no answer). Each climb gets its own bar, and in a session a climb nobody reacted to shows the button only once it is open. Saving is #1577 and no screen shows the bar yet, so it is checked in Storybook inside `AscentEntry`."

Round 3, how the system works: as in round 2.

## Claims

Round 1: every claim about shared code, messages and the app holds. Two about Expo UI were contradicted (#P1, #P2). Not provable by reading: a host that fills a React Native view as the anchor, and TalkBack's focus; task 1.1 tries both.

## Findings

| #    | Raised by         | Where                              | Severity   | Claim                                                                                           | Status     | Reason                                                                               |
| ---- | ----------------- | ---------------------------------- | ---------- | ----------------------------------------------------------------------------------------------- | ---------- | ------------------------------------------------------------------------------------ |
| #P1  | reader, grounding | design.md decision 3               | blocker    | `PopoverView` also reads `isPresented` in `onAppear`, so the delayed opening has a false reason | fixed      | The delay is gone                                                                    |
| #P2  | grounding         | design.md, Checked before building | blocker    | A tooltip can take focus: `TooltipBox` has `focusable`                                          | fixed      | The true reason: one kind of surface                                                 |
| #P3  | reader, grounding | design.md decisions 3 and 4        | major      | Neither system reports the end of closing, and the content cannot close the bubble              | fixed      | `open` belongs to the parent; the bubble stays after its first use                   |
| #P4  | reader, grounding | design.md decision 6               | major      | `adds` is undecided for `view.bars`                                                             | fixed      | With chips yes, with comments only no bar                                            |
| #P5  | reader            | design.md decision 5               | major      | A tap on a read-only chip is dead                                                               | fixed      | It shows the names                                                                   |
| #P6  | reader            | design.md, Guideline pages         | major      | The owner's open choice has no task                                                             | fixed      | Task 1.3 and the section Open                                                        |
| #P7  | grounding         | tasks.md 3.1, 3.2                  | major      | No check, and two components in one task                                                        | fixed      | Split, each with its story                                                           |
| #P8  | reader, grounding | tasks.md 2.2                       | apply-note | `showsAdd` lacks `expanded`, `ClimbRow` lacks `bar`, own bare climbs must stay closed           | fixed      | Named in decision 6 and 2.2                                                          |
| #P9  | reader, grounding | design.md decision 2               | apply-note | Android touch areas overlap by 4                                                                | fixed      | Rows 16 apart, 48 wide                                                               |
| #P10 | reader, grounding | design.md decision 3               | apply-note | `MoreMenu.android.tsx` and its two lessons are not named                                        | fixed      | Named                                                                                |
| #P11 | reader, grounding | design.md, Differences             | apply-note | Differences are missing, two reasons cite a sketch                                              | fixed      | Added, reasons written out                                                           |
| #P12 | reader, grounding | tasks.md 3.5                       | apply-note | `src/ui` in AGENTS.md and the `Notes` story's comment                                           | fixed      | In 1.2 and 3.5                                                                       |
| #P13 | grounding         | tasks.md 1.1                       | apply-note | `src/ui` already holds more than 7 modules                                                      | rejected   | Rejected: older than the plan, no lint, and every shared part of the app lives there |
| #P14 | reader            | design.md, Open                    | major      | A SwiftUI `Menu` cannot stand behind `Bubble`                                                   | fixed      | The section says what each choice changes                                            |
| #P15 | reader, grounding | tasks.md 1.3                       | major      | The fallback comes too early and has no check; `fitToContents` is missing                       | fixed      | Now 3.7 with its check; proposal and motion table follow                             |
| #P16 | reader            | design.md decision 3               | apply-note | Taking back the only reaction removes the button with its closing bubble                        | fixed      | A used button stays                                                                  |
| #P17 | reader            | design.md decision 6               | apply-note | A card without rows has a bar without chips                                                     | fixed      | Named, left to the page                                                              |
| #P18 | grounding         | design.md, Differences             | apply-note | The reason for "Someone" names the wrong rule                                                   | fixed      | Reworded                                                                             |
| #P19 | reader            | design.md decision 3               | apply-note | A used button stays in more cases than meant                                                    | apply-note | In `tasks.md`                                                                        |
| #P20 | reader, grounding | design.md decision 3               | apply-note | The rule cannot hold for `view.bars`                                                            | apply-note | In `tasks.md`                                                                        |
| #P21 | reader            | design.md, Open; tasks.md 3.7      | apply-note | The menu changes the bar's button and needs its stories                                         | apply-note | In `tasks.md`                                                                        |
| #P22 | reader            | design.md, Guideline pages         | apply-note | The page on sheets or menus is not opened                                                       | apply-note | In `tasks.md`                                                                        |
| #P23 | grounding         | design.md, Open                    | apply-note | The sheet reaches the iPad too                                                                  | apply-note | In `tasks.md`                                                                        |
