# Plan review

Status: clean (2026-12-26)

Round 1: e054ea2e6d630f160c80bc8a39ca81f5ac359bd8

Round 2: 6c61f357de67196d9c166c90c20c7844cedd1f20. Confirmed P1 to P9 and P11, reopened P10.

Round 3: 8b8660373384987204fb1f183b99b97ba77bd6a0. Clean. Confirmed P10 and P13.

## Paraphrases of round 1

**What this proposes.** A React Native component `FeedEntry`: avatar, a sentence with bold names, a second line with
summary and time, and a slot for later content. It draws the card the shared `eventCard` returns and appears in Storybook
only. The web's sentence splitter moves to the shared package as `splitSentence`, and the app gets a message lookup by key.

**How the existing system works, per this plan.** `eventCard` turns grouped events into message keys and parameters. The
web resolves a message with marks in place of the names and cuts it there, because German word order differs. The app
already has the avatar, the loading bar, one clock per list, and sizes settled by the ascent row.

## Claims of round 1

All hold except: the avatar of the ascent row dims (only its name does), Expo UI `List` draws every row at once (it is
virtualized), the ascent list was built by hand for that reason (it was the shared host, images and Markdown), `ListItem`
cannot hold growing React Native views (it can), and `actor.id` null always means a deleted account (also a former member).

## Findings

| #   | Raised by         | Where                                   | Severity   | Claim                                                                                              | Status     | Reason or evidence                                                                                      |
| --- | ----------------- | --------------------------------------- | ---------- | -------------------------------------------------------------------------------------------------- | ---------- | ------------------------------------------------------------------------------------------------------- |
| P1  | reader, grounding | design, missing names                   | blocker    | A deleted account reads "Deleted user", not "Someone"                                              | fixed      | The frame draws the name it is given                                                                    |
| P2  | reader, grounding | design, what changes                    | blocker    | The ascent row's avatar does not dim                                                               | fixed      | Its name does                                                                                           |
| P3  | grounding         | design, checked options                 | blocker    | `List` is virtualized, and the ascent row had another reason                                       | fixed      | The true reason: one native host, no images or Markdown                                                 |
| P4  | grounding         | design, checked options                 | blocker    | `ListItem` can hold React Native views                                                             | fixed      | The reason is now the number of hosts                                                                   |
| P5  | reader, grounding | design 3                                | major      | `i18n` already holds seven modules                                                                 | fixed      | `message/key.ts` and `message/sentence.ts`                                                              |
| P6  | reader, grounding | design, guidelines                      | major      | No table of the pages opened                                                                       | fixed      | Added, with links                                                                                       |
| P7  | reader            | design                                  | major      | No comparison with the web                                                                         | fixed      | Added                                                                                                   |
| P8  | reader            | tasks 4                                 | major      | Landscape, tablet and foldable are missing                                                         | fixed      | 4.2, 4.3                                                                                                |
| P9  | reader, grounding | design 5                                | major      | "You joined" would turn into a bar                                                                 | fixed      | Only a sentence that names the person waits                                                             |
| P10 | grounding         | design 5                                | major      | A missing climber can be on its way                                                                | fixed      | Same rule as for the actor                                                                              |
| P11 | grounding         | tasks, bundle size                      | major      | The size check cannot fail                                                                         | fixed      | Dropped; the claim about Metro was confirmed by reading                                                 |
| P12 | both              | proposal, tasks                         | apply-note | Wording on exports, the right tests, the story builders, the date's formatter, "the owner"         | apply-note | Written into the artifacts                                                                              |
| P13 | reader, grounding | design, context and 5 (reopens P10)     | blocker    | A former member's climber name stays empty for good, so the bar would never go                     | fixed      | The claim is limited to the actor; the word for the climber is a requirement on #1577; a story shows it |
| P14 | both              | tasks 1.1, design 5, 7, checked options | apply-note | The key's test moves along; no link without a name; both insets of the line; `List` can host views | apply-note | Written into the artifacts                                                                              |
| P15 | reader, grounding | design 5                                | apply-note | `toAscents` answers null, the word comes from the row; a deleted account keeps its own word        | apply-note | Reworded                                                                                                |
