# Tasks

## 1. The bubble

- [x] 1.1 Create `apps/native/src/ui/bubble/Bubble.tsx`, `Bubble.android.tsx` and `Bubble.stories.tsx` (anchor in the middle, at the top, right and bottom edge). On both systems it opens at its anchor,
      stays on the screen, and closes with the system's motion after a tap outside, which calls `onClose` once, and after a choice inside. A recording shows both.
- [x] 1.2 `apps/native/src/ui/README.md` and the list of `src/ui/` in `apps/native/AGENTS.md` name it.

## 2. What a tap does

- [x] 2.1 Test first: create `apps/native/src/feed/reaction/rules.test.ts` for `chosen` (nobody reacted, somebody else's emoji, the own one, another one) in it. Then `rules.ts`.
  - Test first, each seen red: `chosen` is the only logic of the bar. The components have no test, the stories show them.
- [x] 2.2 Test first: `showsAdd` in `apps/native/src/feed/ascent/rules.test.ts` (single, session, with chips, open, read-only, no bar). Then `entity.ts` and `rules.ts`.

## 3. The components, in `apps/native/src/feed/reaction/`

- [x] 3.1 Create `EmojiChoice.tsx` and `EmojiChoice.android.tsx`. A story opens it with and without an own emoji; a tap reports and closes.
- [x] 3.2 Create `Reactors.tsx`. Stories show few names, enough to scroll, and one on its way.
- [x] 3.3 Create `ReactionChip.tsx`. In a story it takes a tap, a hold and the screen reader's action, and each does only its own.
- [x] 3.4 Create `ReactionBar.tsx` with `ReactionBar.stories.tsx`: nobody yet, one, own, many on two rows, counts of three digits, read-only, and one that keeps what was tapped.
  - Apply note: the button outlives `adds` only after its bubble took the reaction back, not after every use. Until the climb is drawn anew, a tap on such a climb may open nothing more. Accepted.
- [x] 3.5 `Climb`, `ClimbGroup` and `AscentEntry` show the bars. `AscentEntry.stories.tsx`: reactions on one climb of a session, on a single climb, on the reader's own, on a climb that is left out, and a left out one with comments only. The comment on the `Notes` story
      names which climbs open now.
  - Apply note: a bar in `view.bars` goes with its last reaction, and its bubble with it. Accepted.
- [x] 3.6 `apps/native/AGENTS.md` names `src/feed/reaction`.
- [x] 3.7 `OpeningRow` takes `end` and `more`. The plus in `EmojiChoice.tsx` and `EmojiChoice.android.tsx` opens `EmojiSheet` from `AddReaction.tsx`.

## 4. Verification

- [x] 4.1 Prettier, eslint, the native tests and typecheck, `lint:unused`, `lint:duplication`, `lint:health`.
- [x] 4.2 First pictures for iPhone and Android go to the owner before the review.
- [x] 4.3 `/grnyte-verify-native`: every story on both platforms, portrait, landscape, a tablet's and a foldable's size, light and dark, German, large text, a screen reader.
- [x] 4.4 Recordings of choosing, taking back (also the only reaction, from the button of a closed climb), holding, the plus and a choice in its sheet, tapping a read-only chip and opening a climb on both platforms, with reduced motion too, against the table in the design.

Not checked: VoiceOver by ear (the accessibility tree was read instead), German on iOS, the size of a foldable, and the three last fixes for the largest text, the icon and the iPad on a device: they are looked at with the feed page.
