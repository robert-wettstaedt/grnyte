# Plan review

Status: clean (2026-12-24)

## Rounds

- Round 1: snapshot `a056cde2d`. Reader and grounding. 1 blocker, 1 major, 3 apply notes, all fixed.
- Round 2: snapshot `053d194d5`. A fresh reader, grounding resumed. P1 to P5 confirmed. 2 apply notes on task 2.1, noted. Clean.
- Subtraction: the `first` ref and the `setText` at mount go (task 1.1). Tests first: none, the app has no component
  test runner; task 2.1 sees the fault before the fix.

## Round 1, reader

**What this proposes.** On Android, the map's search field comes back empty when it is rebuilt during a search, while the
list and clear button still follow the old text. The plan gives `PillField` its start text as native state
(`useNativeState(start)` passed as `value`) and deletes the `setText` call at mount and the `first` ref. It adds one
requirement to `map/native-controls`: a field created during a search shows the searched text. It is checked on a phone
only, with no automated test. iOS, focus and keyboard, and the field's look are out of scope.

**How the existing system works, per this plan.** The search text lives in app state (`useExplore().search`), which the
plan says outlives the Android activity. A language change makes Android recreate the activity. React then draws the page
again and creates `PillField` with `start` set to the text. An effect at mount calls `setText` on the native field, but
`@expo/ui` registers that handler only while Compose composes the field. The call can therefore arrive too early and be
lost silently. `PillField` also serves the first ascensionist search, which passes no start text.

## Round 1, claims (grounding)

All hold except these.

| Claim                                                       | Verdict                                          |
| ----------------------------------------------------------- | ------------------------------------------------ |
| The search text outlives the activity                       | contradicted (#P1)                               |
| A language change makes Android recreate the activity       | contradicted (#P1)                               |
| An effect at mount can run before the handler is registered | mechanism holds in source, timing needs a device |
| Nothing reports the lost call                               | false in a development build (#P3)               |

## Findings

| #   | raised by         | file:line                         | severity   | claim                                                                                                                                      | status     | reason/evidence                                                      |
| --- | ----------------- | --------------------------------- | ---------- | ------------------------------------------------------------------------------------------------------------------------------------------ | ---------- | -------------------------------------------------------------------- |
| P1  | reader, grounding | design.md:5-7, proposal, spec:6-7 | blocker    | A language change keeps the activity (`locale` in `configChanges`); `AppStack key={locale}` remounts the screens; a restart loses the text | fixed      | Context, proposal and spec name the remount; a restart is a non-goal |
| P2  | reader, grounding | tasks.md                          | major      | No closing sweep, which `openspec/config.yaml` asks for                                                                                    | fixed      | Task 3.1                                                             |
| P3  | grounding         | design.md:11                      | apply-note | A development build logs the rejected `setText`                                                                                            | fixed      | Design says so; task 2.1 looks for it                                |
| P4  | reader, grounding | design.md:16-18                   | apply-note | With `value` alone the cursor starts before the text                                                                                       | fixed      | Decision 2 and task 1.1: a `selection` state at the text's end       |
| P5  | reader            | tasks.md:16                       | apply-note | See the fault on the unfixed app first                                                                                                     | fixed      | Task 2.1                                                             |
| P6  | reader, grounding | tasks.md:13-15                    | apply-note | The unfixed half needs a development build from before 1.1; a tap proves nothing about the cursor                                          | apply-note | Apply notes under task 2.1                                           |
