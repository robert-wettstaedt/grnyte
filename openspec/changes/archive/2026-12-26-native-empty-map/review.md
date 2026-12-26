# Plan review

Status: clean (2026-12-26)

## Rounds

Round 1, snapshot 8e17692a6ada6a87da3df060212b590f058e7881: reader and grounding, 3 blocker, 3 major, 3 apply-note after merging doubles.

Round 2, snapshot ac6c89c1bc9deb92372e2eede1fd304b13eb806b: fresh reader and grounding, 2 major (#P10, #P11), 2 apply-notes. All rows of round 1 confirmed.

Round 3, snapshot 38e48e00622803fe6295b0a18bd717b6219abf22: the same two reviewers, clean, 1 apply-note (#P14).

Paraphrase, what this proposes (round 3): Four places on the native map that show a grey line or nothing will show the shared `ContentNotice`, at the top below the header or field: a place that is gone, a map search without a match, an empty field without recent searches, and a first-ascensionist search without a match. The search notice stays and changes its words while somebody types on. A place counts as gone only once its data has arrived and been read again; a new plain function, `decided`, holds that rule. `SheetForm` gets `empty` for the first ascensionists: on iOS it lies over the form, and on Android it takes the rows' place in the form's own scroll view. Two message keys are added, and no route, table or native build changes.

Paraphrase, how the existing system works (round 3): `stateOf` drops an empty answer as soon as the field's text differs, so the list is blank for about 100 ms, while rows stay until the next answer. `useDetails` says "gone" once its stream has arrived, even if the read still holds the older answer or has failed. `useRead` already reads again on arrival for the ascents. `ClimberList` filters in memory inside a `SheetForm`, which on iOS draws the ground (glass or the system's grouped color). On Android the sheet follows only the first scroll view it finds.

Paraphrase, what this proposes (round 2): Four places on the native map that show a grey line or nothing will show the shared `ContentNotice`, always at the top below the header or field: a place that is gone, a map search without a match, an empty search field without recent searches, a first-ascensionist search without a match. The search notice stays while somebody types on and names the text it answers. A slow answer's indicator lies over it without moving it. A place counts as gone only once its data has arrived and been read again. Two message keys are added, and no route, table or native build changes.

Paraphrase, how the existing system works (round 2): `stateOf` drops an empty answer as soon as the field's text differs, which leaves a gap of about 100 ms. Rows, in contrast, stay until the next answer. On iOS `SearchCover` speaks the search result; on Android a live region does. `useDetails` says "gone" once its stream has arrived, even if the read still holds the older answer or has failed. `PlacePage` then shows only a "not found" title. `useRead` already solves this for the ascents by reading again on arrival. `ClimberList` filters in memory inside a `SheetForm`, which draws its own ground.

Paraphrase, what this proposes (round 1): The native map's grey lines and blank spaces for "nothing here" become the shared `ContentNotice`. This covers a place that is gone, a map search without a match, an empty search field without recent searches, and a first-ascensionist search without a match. A new `SearchNotice` serves both searches. `stateOf` keeps an empty answer on screen until the next one arrives, so the notice does not blink while somebody types. Two message keys are added. No route, table or native build changes.

Paraphrase, how the existing system works (round 1): `useResults` reads matches from the device, and `stateOf` turns the answer into a list state. It currently drops an empty answer as soon as the field's text differs, which leaves a gap of about 100 ms. `SearchList` draws `ResultList` or `RecentList`, inside `SearchCover` while typing and inside `PlacePage` (sheet, card or panel) afterwards. `ClimberList` filters names in memory inside a `SheetForm`. `useDetails` returns `null` for a place that is gone, and today `PlacePage` then shows only a title. On iOS `SearchCover` speaks the search result, and on Android a live region does.

Claims: 29 checked by the grounding reviewer, 3 contradicted (#P1, #P2, #P3), 1 imprecise (the language of Apple's own search text), the rest hold or need a device.

## Findings

| #   | raised by | file:line                 | severity   | claim                                                                        | status     | reason/evidence                                               |
| --- | --------- | ------------------------- | ---------- | ---------------------------------------------------------------------------- | ---------- | ------------------------------------------------------------- |
| P1  | both      | design.md:46              | blocker    | `useGroupColors` is not the form's ground on iOS                             | fixed      | The form stays below and draws its own ground                 |
| P2  | both      | design.md:16              | blocker    | In Android's half-high sheet the middle is off the screen                    | fixed      | Everywhere at the top                                         |
| P3  | both      | design.md:57              | blocker    | Only one of the three grey lines was a live region                           | fixed      | Table in section 6, for each notice                           |
| P4  | grounding | native-controls/spec.md:6 | major      | Android cannot wait until the typing has rested                              | fixed      | The spec names both                                           |
| P5  | reader    | design.md:99              | major      | A false "gone" is left in, against AGENTS.md                                 | fixed      | Section 4, `useRead`, a scenario, task 2.6                    |
| P6  | reader    | design.md:35              | major      | The indicator moves the notice                                               | fixed      | It lies over it, with a story                                 |
| P7  | both      | design.md:54              | apply-note | VoiceOver can speak an outdated "No results"                                 | fixed      | Section 6, task 2.3                                           |
| P8  | grounding | design.md:47              | apply-note | The results page has no details either                                       | fixed      | Section 5, task 2.7                                           |
| P9  | grounding | design.md:29              | apply-note | The header counts 0 for the older text for a moment                          | wontfix    | As it counts older rows today, and the notice names that text |
| P10 | grounding | design.md:59              | major      | On Android the sheet does not follow a second scroll view                    | fixed      | The notice stands inside the form's own                       |
| P11 | both      | tasks.md:19               | major      | Nothing checks the first sync with a place open                              | fixed      | `decided` with a test, and a device check in 2.6              |
| P12 | both      | design.md:59              | apply-note | The overlay could cover the search field                                     | fixed      | Only on iOS now, and it heeds the bar                         |
| P13 | reader    | tasks.md:11               | apply-note | `ui/README.md` says the middle only                                          | fixed      | Task 2.1                                                      |
| P14 | both      | design.md:62              | apply-note | On Android a short notice does not scroll, so a drag may not reach the sheet | apply-note | Under task 2.5                                                |
