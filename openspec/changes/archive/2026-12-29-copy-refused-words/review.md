# Plan review

Status: clean (2026-12-29)

- Round 1: snapshot b225f12c6. Reader and grounding: 1 blocker, 1 major, 2 apply notes.
- Round 2: snapshot 4a7a65383. Reader and grounding: clean, P1 to P4 confirmed. Subtraction ("What goes") and the test seen red first (1.1) are part of the design and the tasks.

## Paraphrases

Round 1, **What this proposes**: The native app's notice of a refused write gets a "Copy" button in place of "Share". One tap puts the person's words on the clipboard, and the button cross-fades to "Copied" for 1.5 seconds while the notice stays where it is. The sentence for a field that someone else changed first loses its request to open the change, in both languages and both apps, because the notice does not always offer Open. The code that hid the notice under the share sheet and closed open Undo toasts is removed.

Round 1, **How the existing system works**: Refused writes are read from `write_outcomes` on the device, and `readRefusals` joins the words of a root write and the writes under it into one `text`. `RefusalCard` shows one of them and hands `text` to the system's share sheet, during which the list hides. Words are offered when the card has no Open, or beside Open when other refused writes stand under it (`dependents`). `useCopy` already copies a text for the parking coordinates: haptic tap, VoiceOver announcement on iOS, and `copied` for 1.5 seconds. The server sends the message's key, so each app shows the sentence it was built with.

## Claims

Round 1: every claim about existing code holds, except the one behind P1. Not checked by a reviewer: that a build without `expo-clipboard` fails at start, and what Android's own confirmation shows.

## Findings

| #   | raised by         | file:line                               | severity   | claim                                                                                                                       | status | reason/evidence                                                                                                     |
| --- | ----------------- | --------------------------------------- | ---------- | --------------------------------------------------------------------------------------------------------------------------- | ------ | ------------------------------------------------------------------------------------------------------------------- |
| P1  | reader, grounding | specs/sync/native-client/spec.md:7      | blocker    | The condition for Copy differs from the rule that the design keeps: `dependents` is 0 for a lone create and unset for edits | fixed  | the requirement says new entry always, edit without Open; a scenario for the edit; the design explains `dependents` |
| P2  | grounding         | tasks.md:12, .openspec.yaml:4           | major      | `ToastHost.stories.tsx` and the card's stories pass `onShare` and are not named                                             | fixed  | both in 2.1, `x-paths` and the proposal's impact                                                                    |
| P3  | reader            | design.md, Guidelines                   | apply-note | No table of the guideline pages                                                                                             | fixed  | "Guidelines read"                                                                                                   |
| P4  | reader            | design.md, The button confirms the copy | apply-note | `fade()` of the action tiles gives this cross-fade already                                                                  | fixed  | the design names and uses it                                                                                        |
