# Plan review

Status: clean (2026-12-28)

## Round 1, snapshot 996692a28af873af61bd548f2d6c4ffcc2044300

Reader: 0 blockers, 1 major, 3 notes. Grounding: 0 blockers, 0 majors, 4 notes.

What this proposes (reader): "Show changes" shows the names of referenced areas, blocks, routes and people instead of tokens. The shared comparison swaps each reference for one private character while it compares, then puts the token back, so a reference is marked whole and the comparison needs no names. Each app replaces the tokens when it draws, through one shared function that also covers deleted, unavailable and still-loading targets. Markdown signs stay as typed, and names are plain text.

How the existing system works (reader): `changeViews` turns an edited text into `before`, `after` and `segments` through `proseDiff`, which uses `diffWords` or `onePart`, and `diffWords` cuts tokens at their signs. The web compares for every card and draws the result once the reader opens the text. The app compares only in the open sheet. Both apps can read names from synced data, but only for rendered Markdown.

| #   | Finding                                                                                                                | Severity   | Ruling                                                                                                |
| --- | ---------------------------------------------------------------------------------------------------------------------- | ---------- | ----------------------------------------------------------------------------------------------------- |
| P1  | `NamedChangeRow` in `text/` breaks `stories.test.ts` for itself and `ChangeRow`, and `change/` is full (reader)        | major      | Fixed: `WithReferences` in place of `NamedMarkdown`, no new row (decisions 5 and 6, tasks 2.1 to 2.3) |
| P2  | The web story shows a closed button and no name (both)                                                                 | apply-note | Fixed: dropped, 3.1 and 4.3 cover it                                                                  |
| P3  | A merged target reads "not found" in the history (reader)                                                              | apply-note | Fixed: stated as intended                                                                             |
| P4  | On the web a late name could move what is below (reader); the read starts with the card, not with the text (grounding) | apply-note | Fixed: decision 3, looked at in 4.3                                                                   |
| P5  | The order of the prop change, and typechecks (grounding)                                                               | apply-note | Fixed: tasks 2.1 and 2.2                                                                              |

## Round 2, snapshot 06e93ead3ec22ad2fa9f3c62e75a63b4086a2506

Reader and grounding: clean, no new findings. P1 to P5 confirmed.

What this proposes (reader): as in round 1. In the app, `NamedMarkdown` becomes `WithReferences`, which reads the names and hands them to its child function, for `Markdown` and the change rows.

How the existing system works (reader): as in round 1.
