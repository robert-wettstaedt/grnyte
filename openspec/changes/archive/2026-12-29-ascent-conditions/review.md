# Plan review

Status: clean (2026-12-29)

Round 1: `55a8fe1f0daaec01845bbd99f41ba667922bf2e6`. Round 2: `262e17975087fb2ed77056dc2000e5fa1dc8fa96`, clean.

## Paraphrase, round 1

**What this proposes.** The native forms that log and edit an ascent get two optional whole-number fields, temperature and humidity, in one card between the date and the notes. Temperature is shown and typed in the reader's unit and stored in whole °C. In Fahrenheit the typed number stays in the field even though the stored value reads one degree off. An edit sends each value only if it changed, a conflict offers both versions at the field, and a refused ascent reopens with both values. The web app, the mutators, the schema and `NumberField` stay as they are.

**How the existing system works, per this plan.** Both forms draw `AscentFields` over `AscentEdit`, whose fields use the server's names, with `null` for nothing. `logAscent` and `saveAscent` queue `ascents.create` and `ascents.update`, whose shared queue entries already write both columns. `refusedAscent` turns a refused write back into form values. `NumberField` with a `step` writes its `value` into its text once, so a value from elsewhere needs a new `key`. `useReader()` answers from the phone's region until the account is read.

## Claims, round 1

34 claims about existing code were checked at the snapshot. None is contradicted. In part: a conflict that arrives keeps the keyboard at the temperature, not at the humidity (#P5). Missing at the snapshot: the way to open a refused ascent, which #1803 brings (#P2).

## Findings

| #   | Raised by         | Where                      | Severity   | Claim                                                                            | Status     | Reason                                                        |
| --- | ----------------- | -------------------------- | ---------- | -------------------------------------------------------------------------------- | ---------- | ------------------------------------------------------------- |
| P1  | reader, grounding | tasks.md 2.2               | major      | `TemperatureField` has no story of its own and `stories.test.ts` fails           | fixed      | Story in 2.2, `stories.test.ts` out of `x-paths`              |
| P2  | grounding         | tasks.md 3.2               | major      | No task for the rebase onto #1803, without which no refused ascent can be opened | fixed      | Task 3.1, and the risk in the design                          |
| P3  | grounding         | tasks.md 1.3               | apply-note | 45 °C is inside the schema's range, so the test proves nothing                   | fixed      | 55 °C, and the queued args are checked                        |
| P4  | reader, grounding | spec, design "Differences" | apply-note | The first press on an empty field differs from the web                           | fixed      | The scenario names the numbers, and it is a listed difference |
| P5  | grounding         | design "From elsewhere"    | apply-note | The humidity is made anew when the card splits                                   | fixed      | Said so. It holds for the second field of every `FieldCards`  |
| P6  | reader            | design "From elsewhere"    | apply-note | Without a conflict `version` is `undefined`, so the key needs "0"                | fixed      | Said so                                                       |
| P7  | reader            | design "From elsewhere"    | apply-note | On Android the row's host is made anew and the rows below may slide              | apply-note | Under 3.5                                                     |
| P8  | reader            | design "State changes"     | apply-note | In a first sync the unit can arrive while someone types                          | fixed      | Wording. The value that was typed stays, in the other unit    |
| P9  | reader            | tasks.md 3.3               | apply-note | The foldable is missing                                                          | fixed      | In 3.4                                                        |
| P10 | grounding         | proposal "What Changes"    | nit        | The addresses of the forms are not named                                         | fixed      | Named                                                         |
