# Plan review

Status: clean (2026-12-28)

## Round 1, snapshot daa43aff1

**What this proposes** (reader): In the native map filter, taps that come before the next render overwrite each other, and "Apply" right after a tap can hand over an older draft. The change makes `setRest`, and `onChange` of `FilterForm` and `ClimberList`, take a function from draft to draft. A single ref holds the latest whole draft, grade range included. `latest()` replaces `latestRange()`, and "Apply" becomes `apply(latest())`. The look, the text and the data do not change.

**How the existing system works** (reader): `DraftProvider` holds the open sheet's filter in two states: `range` (the grades) and `rest` (everything else). They are split so that moving a grade thumb does not read the routes again. The range is also written to a ref at once, and "Apply" reads it from there. `rest` has no such ref: each caller builds a finished draft from the `rest` it was rendered with. The form field for a route's tags (`useTags`) already passes a change instead, and this plan copies that.

Claims: 18 checked, all hold.

| #   | Raised by         | Where        | Severity   | Claim                                                           | Status     | Reason                                                |
| --- | ----------------- | ------------ | ---------- | --------------------------------------------------------------- | ---------- | ----------------------------------------------------- |
| P1  | reader, grounding | design.md    | apply-note | The range in the ref could leak into `rest`                     | apply-note | Under 2.1, with a check in 1.1                        |
| P2  | reader, grounding | tasks.md 3.1 | apply-note | The run before the fix is listed after it                       | apply-note | Under 3.1                                             |
| P3  | reader            | tasks.md 1.1 | apply-note | The test proves nothing if it does not mount the real pages     | apply-note | Under 1.1                                             |
| P4  | grounding         | tasks.md 2.1 | apply-note | `climbers.tsx` and two stories pass a setter on and are unnamed | apply-note | Under 2.1                                             |
| P5  | reader            | proposal.md  | apply-note | The non-goal about names has no context                         | rejected   | It keeps apart what other open work changes; harmless |

To remove while building: `latestRange`.
