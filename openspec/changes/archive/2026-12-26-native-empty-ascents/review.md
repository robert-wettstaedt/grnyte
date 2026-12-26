# Plan review

Status: clean (2026-12-26)

## Rounds

Round 1, snapshot e46966cc75ca8fba3eb3b0e98fa94724da2d67ec: reader and grounding, 2 blocker, 5 major after merging doubles.

Round 2, snapshot 02e61e80e9129903ce701ef2bd47449261cc1876: fresh reader and grounding, 2 blocker (#P7 reopened, #P17), 1 major (#P5 reopened), 2 apply-notes. All other rows confirmed fixed. The grounding reviewer checked `useRead` against the installed packages: it holds.

Round 3, snapshot a7aea8f4088e43f94cb1ddbdacab6f720ebe4574: fresh reader and grounding, clean, 1 apply-note (written into task 3.1).

Paraphrase, what this proposes (round 3): The native list of a route's ascents, and the link to one ascent, replace their grey line with the existing `ContentNotice`. It names the reason nothing shows: no ascents yet, none of the chosen type (with "Show all"), route or ascent gone, not downloaded while offline, a failed read (with "Retry"). `listState` and `missing` choose the reason, and `noticeOf` turns it into texts and a button. A new `useRead` changes the query when its stream arrives or on "Retry", so an older answer never counts as "missing". On iOS the notice speaks its words itself after one second while the page is in front, and only once for the same words.

Paraphrase, how the existing system works (round 3): Pages read live from the device's database, which PowerSync streams (guidebook, region activity) fill. When a stream reports arrival, a watched query still holds its older answer. The profile's numbers already work around this by changing the query and ignoring `settings-changed` results. "Offline" means not connected and an attempt to connect has failed; that line exists in two modules today. The list restarts under a new key after loading, so its first content does not fade. Android's live region speaks by itself, and iOS has none.

Paraphrase, what this proposes (round 2): The native list of a route's ascents, and the link to one ascent, replace their grey line with `ContentNotice`. The notice gives the reason there is nothing to show: no ascents, none of the chosen type (with "Show all"), route or ascent gone, not downloaded while offline, a failed read (with "Retry"). `listState` and a new `missing` pick the reason, and `noticeOf` turns it into texts and a button. A new `useRead` makes the query change when its stream arrives or on "Retry", so an older answer never counts as "missing". The notice stands in the middle of the free room, and with `announce` it speaks on iOS.

Paraphrase, how the existing system works (round 2): Pages read live from the device, and PowerSync streams (guidebook, region activity) fill it. A watched query still holds its older answer when a stream reports that it has arrived. The profile's numbers solve this by changing the query and ignoring results marked `settings-changed`. "Offline" means not connected and a connection attempt has failed; that line exists twice today. The list starts anew after loading, so its first content shows without a fade. iOS insets scroll content under its bars, and Android's page starts below its bar.

Paraphrase, what this proposes (round 1): The native list of a route's ascents, and the link to one ascent, replace their single grey line with the `ContentNotice` view. It gives a reason: no ascents, none of the chosen type (with "Show all ascents"), route or ascent gone, not downloaded while offline, or a failed read (with "Retry"). `listState` gains the states `failed` and `notDownloaded`. A plain `noticeOf` turns a state into texts and a button, and `Retryable` remounts the page's content for "Retry". The notice stands in the middle of the free room below the header, and VoiceOver is told its words through `useAnnounce`.

Paraphrase, how the existing system works (round 1): The page reads its rows live from the device, and PowerSync streams (guidebook, region activity) fill the device. A missing thing may only be called missing once its stream has arrived, and a stream that arrived once counts as arrived offline too. "Offline" means not connected and an attempt to connect has failed; that line exists twice today. The list restarts under a new key after loading, so its first rows or notice show without a fade. iOS moves scroll content below its bars, while Android's page starts below its bar.

Claims: 32 checked by the grounding reviewer, 2 contradicted (#P1, #P2), 1 imprecise (#P13), none missing.

## Findings

| #   | raised by | file:line      | severity   | claim                                                              | status     | reason/evidence                                                      |
| --- | --------- | -------------- | ---------- | ------------------------------------------------------------------ | ---------- | -------------------------------------------------------------------- |
| P1  | both      | design.md:42   | blocker    | `AscentList` does not have the insets for `AscentLink`             | fixed      | `AscentLink` gets a `SafeAreaProvider`                               |
| P2  | grounding | design.md:103  | blocker    | `useBringIntoView` does not wait for the inset                     | fixed      | The fallback is described itself                                     |
| P3  | reader    | design.md:13   | major      | A stream that has arrived does not mean the read is current        | fixed      | Section 3, `useRead`, a scenario and task 4.3                        |
| P4  | reader    | design.md:44   | major      | A hidden filter traps the reader on a type                         | fixed      | The filter stays wherever the route is known                         |
| P5  | both      | tasks.md:8     | major      | `src/sync` is full                                                 | fixed      | `sync/read/`; reopened in round 2, `essentials.ts` moves in too      |
| P6  | reader    | design.md      | major      | No guidelines table                                                | fixed      | Section 1 points to the one that covers the only new view            |
| P7  | reader    | tasks.md:30    | major      | That iOS speaks is never checked                                   | fixed      | Checked in 3.1; reopened in round 2, the view has a timer of its own |
| P8  | grounding | tasks.md:20    | major      | "Retry" needs split screens, stories and checks no task names      | fixed      | No new mount: the query changes with each try                        |
| P9  | reader    | tasks.md       | apply-note | No comparison with the PWA page                                    | fixed      | Section 9, task 4.6                                                  |
| P10 | reader    | design.md:81   | apply-note | Two German texts read wrong                                        | fixed      | Reworded                                                             |
| P11 | reader    | design.md:87   | apply-note | "Show all ascents" is long                                         | fixed      | "Show all"                                                           |
| P12 | both      | design.md:61   | apply-note | Speaking without a focus check, and a platform check in a screen   | fixed      | `announce` on the view, set while the page is in front               |
| P13 | grounding | design.md:53   | apply-note | "By the height of the bars" is wrong                               | fixed      | Reworded                                                             |
| P14 | reader    | design.md:10   | apply-note | Which reads count as failed                                        | fixed      | Section 3                                                            |
| P15 | grounding | .openspec.yaml | apply-note | `AGENTS.md` is not in the paths                                    | fixed      | Added                                                                |
| P16 | grounding | design.md      | apply-note | Most notices name no symbol                                        | fixed      | Column in section 2                                                  |
| P17 | grounding | design.md:115  | blocker    | The PWA's failed read has no retry                                 | fixed      | Table corrected                                                      |
| P18 | grounding | design.md      | apply-note | The same notice is spoken again when the page returns to the front | fixed      | It remembers what it spoke                                           |
| P19 | grounding | design.md      | apply-note | An old read that fails while the query changes counts for a moment | wontfix    | The new read corrects it at once, and it needs a failing database    |
| P20 | reader    | tasks.md:24    | apply-note | No story sets `announce`, and a return to the front is not checked | apply-note | Under task 3.1                                                       |
