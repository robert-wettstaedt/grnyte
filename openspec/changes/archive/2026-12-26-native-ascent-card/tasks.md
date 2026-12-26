# Tasks

## 1. The claim, shared

- [x] 1.1 Test first: create `packages/shared/src/entities/feed/event/card/claim.test.ts`: 0, 60, 61, 350 and 351 days, one and a half years, the
      hardest climb, the community.
- [x] 1.2 Create `card/claim.ts` with `claimMessage`, from the web's `projectBanner`. The tests of 1.1 pass.
- [x] 1.3 Test first: `CardAccolade` gets `ref` (modify `card.ts`, `card.test.ts`): of the claiming send in a session, and of the promoted event. The web's
      fixtures with an accolade get one.
      Apply note: a promoted upload stands for its parent, the ascent, so its `ref` is the parent's. Test that case.
- [x] 1.4 Web: `EventCard.svelte` resolves `claimMessage`; `projectBanner` goes. `EventCard.svelte.test.ts` pins the texts from 60 to 946 days and
      passes unchanged except for the `ref`.

## 2. The shell of a row

- [x] 2.1 Add a story to `AscentRow.stories.tsx` that opens and closes on a tap. Before any other edit, take pictures of the closed, open and highlighted stories
      and a recording of that one, on the Android phone and an iPhone.
      Apply note: the parent commit can be served later just as well, so the pictures before and after may be taken in one go.
- [x] 2.2 Create `apps/native/src/ascents/row/ToggleRow.tsx` with `ToggleRow.stories.tsx` (closed, open, highlighted, plain, both grounds) and put
      `AscentRow` on top of it, its props unchanged.
- [x] 2.3 The same pictures are identical, and the recording moves the same way.
      Compared by eye. One change on purpose: the press color now shrinks with a closing row. The recording was judged on the iPhone only.
- [x] 2.4 Create `TypeBadge.stories.tsx`: a component used from another folder needs a story. `src/stories.test.ts` passes.

## 3. What a climb says

- [x] 3.1 Create `apps/native/src/feed/ascent/entity.ts`, the app's entity type. The typecheck passes.
- [x] 3.2 Test first: create `rules.test.ts`: the claim's climb comes first, the community's too; the order stays without a claim and when its climb is not
      among the rows; when a row opens (note, own grade, stars, conditions, none, stars of 0); `spokenClimb` with everything and with
      nothing, in English and German.
- [x] 3.3 Create `rules.ts`. The tests of 3.2 pass.
- [x] 3.4 Test first: `onTintWash` in `theme/roles.ts` with its contrast in `roles.test.ts`.
      Apply note: `onPrimaryContainer` joins the `Material` type and the test's fixture. Android's contrast is measured in 5.3.

## 4. The components, in `apps/native/src/feed/ascent/`

- [x] 4.1 `FeedEntry` and its line move with the spring (modify `feed/entry/FeedEntry.tsx`). Its stories look as before.
- [x] 4.2 Create `ClaimStrip.tsx`, `Climb.tsx` and `ClimbGroup.tsx`; make `cardOf` in `feed/entry/stories.fixture.ts` generic over the entity.
- [x] 4.3 Create `PhotoStrip.tsx` and `AscentEntry.tsx`.
- [x] 4.4 Create `AscentEntry.stories.tsx`: one ascent bare, one with everything, a session of four, a session with more, each kind of claim, a claim on
      the third climb, a long route name with a claim, a route without a name, a deleted ascent, no grade and stars, photos and a video, and two entries below
      each other. Every story opens in Storybook without a warning, and the sentence calls a video a video.
- [x] 4.5 `apps/native/AGENTS.md` names `src/feed/ascent`.

## 5. Verification

- [x] 5.1 Prettier, eslint, the tests and typechecks of all three packages, `lint:unused`, `lint:duplication`, `lint:health`.
- [x] 5.2 First pictures for iPhone and Android go to the owner before the review.
- [x] 5.3 `/grnyte-verify-native`: every story on both platforms, portrait, landscape, a tablet's and a foldable's size, light and dark, German, large text, a screen reader.
      TalkBack was heard; for VoiceOver only the tree was read. Not checked: dark on the iPad.
- [x] 5.4 Recordings of opening and closing a climb on both platforms, with reduced motion too, against the table in the design.
- [x] 5.5 The web feed's banner at 375x667 and 1280x800 in English and German reads as before.
      Compared 3,004 texts in the running web app, in both languages, with the old wording: identical. The markup around them is unchanged.
