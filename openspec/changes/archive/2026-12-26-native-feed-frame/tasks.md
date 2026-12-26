# Tasks

## 1. The sentence, shared

- [x] 1.1 Move `packages/shared/src/i18n/messages.ts` to `i18n/message/key.ts`, its test to `key.test.ts` beside it, and fix its three imports (`card/verbs.ts`,
      `card/cardView.ts`, the web's `change/change.ts`). The typechecks pass.
- [x] 1.2 Test first: create `packages/shared/src/i18n/message/sentence.test.ts`. It cuts a German sentence whose verb ends
      it, one that starts with a name, one with the same name twice, and one without any.
- [x] 1.3 Create `packages/shared/src/i18n/message/sentence.ts` with `splitSentence` and the segment type.
- [x] 1.4 The web's `splitMessage` calls it and loses its own mark and segment type. `message.test.ts` and
      `EventCard.svelte.test.ts` pass unchanged.

## 2. The words of an entry

- [x] 2.1 Create `apps/native/src/i18n/byKey.ts`.
- [x] 2.2 Test first: create `apps/native/src/feed/entry/words.test.ts`: the second line with and without a summary and a
      climbing date (in a time zone west of Greenwich), and which sentences wait for a name (design 5), in English and
      German.
- [x] 2.3 Create `apps/native/src/feed/entry/words.ts`.

## 3. The component

- [x] 3.1 Create `Sentence.tsx` and `FeedEntry.tsx` in `apps/native/src/feed/entry/`.
- [x] 3.2 Create `FeedEntry.stories.tsx`: joined, left, role changed, deleted, import, own entry, own entry with its name on
      its way, name on its way, deleted account, former member as the actor and as the climber, somebody else's ascent with the climber's name on its way,
      thing without a name, very long names, content inside, and three entries below each other.
  - Apply note: build each card with `groupEvents` and `eventCard` from `@grnyte/shared/entities/feed/event/event.harness`
    events, not by hand. "Joined" is the verb `accept`.
- [x] 3.3 `apps/native/AGENTS.md` names `src/feed/`.

## 4. Verification

- [x] 4.1 Prettier, eslint, the shared and native tests, the web's `ui/i18n` and feed tests, the typechecks of all three
      packages, `lint:unused`, `lint:duplication`, `lint:health`.
- [x] 4.2 `/grnyte-verify-native` on simulators: every story on an iPhone and an iPad, portrait and landscape, light and
      dark, German, large text and with the accessibility tree.
      Not checked: dark on the iPad.
- [x] 4.3 The same stories on the Android phone, with a tablet's and a foldable's window size too, and with TalkBack.
      The foldable's size and TalkBack were checked with the ascent card inside the frame (#1575).
- [x] 4.4 The web feed at 375x667 and 1280x800 in English and German: the sentences read as before.
