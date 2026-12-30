# Plan review

Status: clean (2026-12-30)

## Rounds

### Round 1, snapshot 6f91577b7: not clean

**What this proposes** (reader): On Android, a form that is refused, or saved with a required field empty, scrolls to the first failing field, whatever kind it is. Today it opens a dialog that names the field. `FormBody.android.tsx` keeps a map of row views by field name and acts on the `target` that only the iPhone uses now. It scrolls as little as needed, and again when the keyboard opens. Typed fields still take the focus. For the others a screen reader reads out the field and its error, so the two `tellRefusal` files and the `field` of `showRefusal` go. A refusal that belongs to no field keeps its dialog.

**How the existing system works, per this plan** (reader): `useFormCheck` makes a `Check` for each incomplete press and each refusal. `useCheck` runs in every field; the first failing one claims the check and calls `show(name)`, which sets `target` (`ask`, `focused`, `row`). It calls `show` again after 500 ms if no field has the focus. Fields with a `ref` then get the focus. The others call `tellRefusal` after a second, which announces on iOS and opens a dialog on Android, unless the refusal was read before. Android's form is a React Native `ScrollView` whose fields all stay mounted. It ignores `target` and only follows the focus, while iOS scrolls through the native module `scroll-to-row`.

**Claims** (grounding): 27 claims about existing code checked, 25 hold. Contradicted: #P1 and #P2.

### Round 2, snapshot 83432b0e9: clean

**What this proposes** (reader): On Android, a form that is refused, or saved with a required field empty, scrolls to the first failing field of any kind. It no longer opens a dialog that names the field. Each Android row registers its outermost view by field name in a map owned by `FormBody.android.tsx`. When `target.ask` changes, the form measures the scroll view, its content and the row, and scrolls as little as needed. It jumps with reduced motion, and a row higher than the page goes to its end, where the error stands. Typed fields still take the focus, and `useCheck` announces the others with name and error. So both `tellRefusal` files, the `known` argument and the `field` of `showRefusal` go, and Android drops the general "This field is required" at the press. A refusal that belongs to no field keeps its dialog, and the iPhone does not change.

**How the existing system works, per this plan** (reader): `useFormCheck` makes a `Check` for each incomplete press and each refusal. The first failing field claims it in `useCheck` and calls `show(name)`, which sets `target`. It calls `show` once more after 500 ms if no field has the focus. Fields with a `ref` take the focus, and React Native then jumps to the field's whole Compose part. Android's scroll view does that again when the keyboard makes it lower. The others call `tellRefusal` after a second, which announces on iOS. On Android it opens a dialog, or announces if the refusal was read before. Android's form keeps every row mounted and ignores `target`, while the iPhone scrolls through native code.

**Claims** (grounding): 9 claims in the diff checked, 8 hold. That TalkBack reads the error of a focused field is only shown by task 3.4.

## Findings

| #   | Raised by         | Where                              | Severity   | Claim                                                                                          | Status     | Reason                                                                  |
| --- | ----------------- | ---------------------------------- | ---------- | ---------------------------------------------------------------------------------------------- | ---------- | ----------------------------------------------------------------------- |
| #P1 | reader, grounding | design.md:72                       | blocker    | A tap on another field does not set `focused` to false, so a height change pulls the form back | fixed      | The scroll on a height change is gone; checked in 3.2                   |
| #P2 | grounding         | design.md:72                       | blocker    | Android scrolls to the focused view also when the keyboard makes the scroll view lower         | fixed      | Stated in Context, and the reason that no second scroll is needed       |
| #P3 | reader            | design.md:91, tasks.md:30          | major      | How TalkBack says the error only once is left open                                             | fixed      | Decided: no general sentence at the press on Android, with a test (2.2) |
| #P4 | reader, grounding | tasks.md:12, 25                    | major      | The story has no ascent type, and "Higher than the page" has no step on a device               | fixed      | Task 1.3, and a step in 3.2 and 3.3                                     |
| #P5 | reader, grounding | design.md:25                       | apply-note | `useBringIntoView` is not named                                                                | fixed      | In the table, and its way of measuring is used                          |
| #P6 | reader            | tasks.md:25                        | apply-note | Themes and German are not named                                                                | fixed      | A line in 3.2                                                           |
| #P7 | grounding, reader | tasks.md, 1.3                      | apply-note | The name `type` is taken in the story                                                          | apply-note | Under task 1.3                                                          |
| #P8 | grounding         | design.md, "When the form scrolls" | apply-note | In the first 500 ms the form scrolls once more, as on the iPhone                               | apply-note | Under task 3.2                                                          |
