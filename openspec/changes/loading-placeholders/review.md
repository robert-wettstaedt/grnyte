# Plan review — loading-placeholders (#1926)

The plan was rewritten on 2026-12-31 after the owner chose the edit-form look (disabled real form + one
top-bar progress indicator after 500 ms, slow note after ~10 s; placeholder rows only for unknown-structure
content). The earlier rounds (thermo + 3 rounds) concerned the skeleton-form approach and were dropped with it.

Plan review of the re-planned change:

- Round 1 (snapshot 509f7ef6): reader 14 + grounding 13 findings (phantom skeleton removals, missing seam and
  x-paths, Save-disabled vs Android rule, settings header/defaults, BlockMove, stories, module limit, Retry
  key). Fixed in snapshot 27a9380e.
- Round 2 (snapshot 27a9380e): reader confirmed 12/14 + 7 findings (BlockMove through FormBody, 500 ms clock
  ownership, Placeholder 250 ms announcement, nonexistent loaded announcement, WaitingContext.tsx story rule,
  mockup citation, create-mode wording); grounding 10 findings (FormBody.android missing from x-paths,
  WaitingContext must be `.ts`, BlockMove full-bleed impossible through FormBody, loaded announcement
  nonexistent, picker row needs optional value, create-mode wording, state 'waiting' only, mockup citation,
  announceOnce test seam, non-goal wording). Fixed in this revision: BlockMove own waiting branch with static
  fill; one clock owner per wait (`FormWaiting`/`BlockMove`/`settings.tsx` compute `indicator`/`slow` with
  `useDelayedTrue`, `WaitingIndicator` presentational with `visible`/`slow`); `WaitingContext.ts`;
  `LoadingScreen` `shown` prop; loaded announcement dropped; picker rows value optional; seed-value wording;
  `state === 'waiting'`; mockup citation removed; x-paths add `FormBody.android.tsx`; non-goal wording fixed.
- Round 3 (snapshot a67b5562): reader all 7 prior confirmed + 3 nits; grounding all 10 prior confirmed + 4 nits
  (settings dimming in SettingsForm not FormBody; drop delayMs/slowMs props; seed wording incl. new-ascent date;
  common_retry wording). All nits applied in this final revision.

Plan review clean: 2026-12-31 (round 3, only nits).

## Subtract

Before adding: `FormWaiting` loses its 500 ms timer and `m` import; `settings.tsx` loses its render-nothing
branch; `usePickerRow`'s value becomes optional. Skeleton attempt already absent (worktree reset to develop +
kept parts re-applied).

## Test-first

`useDelayedTrue` Node test red first; `WaitingIndicator` story; existing row stories; device pass for timing,
screen readers, reduced motion and disabled fields.
