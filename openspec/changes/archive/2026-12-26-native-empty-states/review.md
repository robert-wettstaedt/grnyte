# Plan review

Status: clean (2026-12-26)

## Rounds

Round 1, snapshot 203dbb29e7ed444fa92f1da49496f3db22625048: reader and grounding, 1 blocker, 7 major after merging doubles.

Round 2, snapshot 6e7424f5be43a5e47ba155a086f86b2852ddd884: reader and grounding, 0 blocker, 1 major (#P8 reopened), 4 apply-notes after merging doubles. All other rows confirmed fixed.

Round 3, snapshot ccc9b1675c8133904c25dcdf52cfe4f5eb957135: reader and grounding, clean, 3 apply-notes after merging doubles. After it, the simulator's results went into the risks, and the spec's heading was relaxed for iOS as the design had announced.

Paraphrase, what this proposes (rounds 2 and 3): The change adds one native view, `ContentNotice`, that stands in for content a page does not have: a symbol, an optional title, one sentence and at most one button, centered in the room the page gives it. iOS uses SwiftUI's `ContentUnavailableView`. Android draws the same arrangement from an icon, React Native text and the app's own outlined `FormButton`. It fades in, does not speak by itself on iOS, and is a live region on Android. The change also gives `map-pin-x` its platform symbols, and adds stories and doc notes. No page uses the view yet: `native-empty-ascents` and `native-empty-map` do that and bring the texts.

Paraphrase, how the existing system works (rounds 2 and 3): Pages show one grey line at the top for an empty list, a missing entry or a failed read. That line is a live region on Android, and iOS has no live regions. Symbols come from a shared list, and `npm run icons` generates the native files. Platform differences live in `.tsx`/`.android.tsx` pairs. `FormButton` brings its own `Host` on Android but not on iOS. `useLayoutMotion` supplies the 150 ms fade, and lists skip it on first load because they start anew after the placeholders. iOS bars move a scroll view's content without making it shorter. `SearchCover` already announces search results once typing has rested.

Paraphrase, what this proposes (round 1): The plan adds one reusable native view, `ContentNotice`, for a page that has nothing to show. It has a symbol, an optional title, one sentence and at most one button, centered in the room the page gives it. iOS uses SwiftUI's `ContentUnavailableView`. Android draws the same arrangement with React Native text and a Compose tonal button. It fades in, announces itself and gets stories, and `map-pin-x` gets platform symbols. No page uses it yet: two later changes do that and bring the texts.

Paraphrase, how the existing system works (round 1): Native pages show an empty list, a missing entry or a failed read as one grey line at the top, which is a live region on Android. Icons come from a shared list, and `npm run icons` generates the native files from it. Platform differences live in `.tsx`/`.android.tsx` pairs, and Expo UI parts sit in a `Host`. `useLayoutMotion` gives the fades and `useAnnounce` speaks on iOS. The photo viewer has its own `PageNotice`, which stays.

Claims: 24 checked by the grounding reviewer, 1 contradicted (#P1), none missing, one SwiftUI behaviour left to the simulator (a view that takes all the height it is offered).

## Findings

| #   | raised by | file:line                 | severity   | claim                                                                     | status  | reason/evidence                                                                                                |
| --- | --------- | ------------------------- | ---------- | ------------------------------------------------------------------------- | ------- | -------------------------------------------------------------------------------------------------------------- |
| P1  | grounding | design.md:24              | blocker    | A Compose host does not take the touch that starts a scroll               | fixed   | Reason dropped, the missing heading stands                                                                     |
| P2  | both      | tasks.md 2.1              | major      | The export never reaches the new files                                    | fixed   | Story bundles are checked for the module                                                                       |
| P3  | both      | design.md:25              | major      | The app's own button is not named                                         | fixed   | `FormButton` is reused, no tonal button                                                                        |
| P4  | grounding | tasks.md 2.3, 2.4         | major      | No verification step, two edits in one                                    | fixed   | Fade is in 2.1, announcement dropped, docs have a check                                                        |
| P5  | reader    | design.md:34              | major      | `flexGrow: 1` is not the free room under iOS bars                         | fixed   | The contract is the room less the insets                                                                       |
| P6  | reader    | spec.md:5,19              | major      | The spec states what pages do, which this change does not deliver         | fixed   | Requirements are about the notice                                                                              |
| P7  | reader    | design.md:41              | major      | Announcing each change reads out every letter of a search, twice          | fixed   | The view does not speak on iOS                                                                                 |
| P8  | reader    | spec.md:53                | major      | No fade where a list has just loaded                                      | fixed   | Reopened in round 2: the spec still asked for the fade after placeholders. Spec and design now name both cases |
| P9  | both      | design.md:36              | apply-note | `fixedSize` repeats what `Host` does                                      | fixed   | Dropped                                                                                                        |
| P10 | both      | design.md:31              | apply-note | An empty title keeps an empty label                                       | fixed   | Listed under Risks, checked in 3.2                                                                             |
| P11 | grounding | design.md:57              | apply-note | `onLayoutContent` cannot give the minimum                                 | fixed   | Fallback reworded                                                                                              |
| P12 | grounding | tasks.md 1.1              | nit        | The task is unticked but done                                             | fixed   | Ticked, seen red before the run                                                                                |
| P13 | both      | spec.md:17                | apply-note | Without a title the empty label may leave a gap, and no fallback is named | fixed   | Risk names the check and the fallback                                                                          |
| P14 | grounding | design.md:63              | apply-note | "Checked first" has no task                                               | fixed   | In task 3.1                                                                                                    |
| P15 | both      | design.md:32              | apply-note | `FormButton` needs a test id, the notice names none                       | fixed   | Always `noticeAction`                                                                                          |
| P16 | reader    | design.md:25              | apply-note | A long label of an inline button can pass the edge on Android             | fixed   | Risk with fallback, long label in the story                                                                    |
| P17 | both      | design.md, Risks          | apply-note | The fallback without a title leaves an empty sentence instead             | fixed   | Not needed: no stop and no empty line on the simulator                                                         |
| P18 | reader    | tasks.md 3.1              | apply-note | The pictures cannot show a VoiceOver stop                                 | fixed   | The tree was read together with them                                                                           |
| P19 | reader    | ContentNotice.stories.tsx | apply-note | Automatic insets could put the story's notice too low                     | wontfix | It stands in the middle on the simulator                                                                       |
