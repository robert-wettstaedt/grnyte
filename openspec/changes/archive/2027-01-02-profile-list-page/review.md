# Plan review

Status: clean (2027-01-01, two rounds; subtract and test-first folded into the tasks)

## Round 1

Snapshot: `f2d1ff5ddd0b2f8a8be482b6a9421aed910fc0e8`

| #   | Raised by         | Where                    | Severity   | Claim                                                                                                   | Status     | Reason                                                                                  |
| --- | ----------------- | ------------------------ | ---------- | ------------------------------------------------------------------------------------------------------- | ---------- | --------------------------------------------------------------------------------------- |
| P1  | reader, grounding | design 1, 3; spec        | blocker    | `useFavorites().state` counts blocks and areas: "0 routes" above nothing, and "No favorites yet" untrue | fixed      | `routesState`, task 1.5, "No favorite routes", two scenarios                            |
| P2  | reader, grounding | spec, design 3           | major      | A placeholder is not as high as a row whose texts wrap                                                  | fixed      | limited as the card's spec                                                              |
| P3  | reader            | spec                     | major      | The control's scenario cannot be checked here: no list of this change has one                           | fixed      | holds partly: the slot stays, agreed with #1849; the scenario only says where it stands |
| P4  | reader, grounding | .openspec.yaml, task 2.5 | apply-note | `findings.md` is tracked under `.agents/`                                                               | fixed      | path corrected                                                                          |
| P5  | reader, grounding | tasks                    | apply-note | Three `fallow-ignore-file` comments become stale                                                        | apply-note | under 1.5                                                                               |
| P6  | reader            | design 5                 | apply-note | Loading placeholders that become rows would all count as arrivals                                       | apply-note | under 2.1                                                                               |
| P7  | reader            | design 7                 | apply-note | A single placeholder row is still a button without a name                                               | apply-note | under 2.1                                                                               |
| P8  | reader            | design 1                 | apply-note | `LoadingScreen` is not considered                                                                       | apply-note | under 2.2                                                                               |
| P9  | reader            | spec                     | nit        | Reduced motion: the photo's fade is an exception                                                        | fixed      |                                                                                         |
| P10 | grounding         | tasks 2.1                | apply-note | `PlaceCell` imported from outside its folder fails `stories.test.ts`                                    | apply-note | under 2.1                                                                               |
| P11 | grounding         | tasks 2.2, 2.4, 2.5      | apply-note | Three tasks without a verification step, 2.5 joins two edits                                            | fixed      | steps added, 2.5 split                                                                  |

### Paraphrases

Reader, "What this proposes": The native profile tab gets a pushed page that lists every route of one of the person's lists. First ascents and
favorites come now; the two project lists come with #1849. The page knows all route ids but reads only the rows near the screen, in steps of 20, and
shows placeholders for the rest. It draws one FlashList card under a line such as "24 routes", with room there for a list's own control. It has
states for loading, not downloaded, failed and empty. It writes nothing and adds two texts in English and German.

Reader, "How the existing system works, per this plan": Each list has its own hook (`useFirstAscents`, `useFavorites`) that gives ids in order, plus
`state` and `retry`, from tables synced to the device. `useRouteRows` turns ids into rows, and `cardLink` turns a row into what the profile's card
draws. That card shows six routes and ends in "Show all 24", which has no page to open yet. The open place's sheet on the map already has a FlashList
with cells keyed by row and motion for changes, and the plan reuses those parts. Expo Router's stack gives the title, the way back and the kept
scroll place.

Both match what is meant. Grounding: 38 claims, 36 hold, 2 contradicted (P1, P2), none missing.

## Round 2

Snapshot: `a77c7e6b1058a7bce21e131e2942cc188c89b61b`

| #   | Raised by | Where    | Severity   | Claim                                         | Status     | Reason    |
| --- | --------- | -------- | ---------- | --------------------------------------------- | ---------- | --------- |
| P12 | reader    | spec     | nit        | Reduced motion: the icon fades like the photo | fixed      |           |
| P13 | reader    | task 1.5 | apply-note | The named test does not reach `useFavorites`  | apply-note | under 1.5 |

Reader and grounding confirmed every `fixed` row of round 1. The reader's paraphrases match what is meant, now with `routesState` and three texts.
