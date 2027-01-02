# Tasks

## 1. The shared head of an entry

- [x] 1.1 Take "before" screenshots of the `FeedEntry`, `PlainEntry`, `RowsEntry` (with its claim) and `EditEntry` (with its closing arrow) stories on the iPhone simulator and the Android phone (light, default text size), kept for 1.4
  - Apply note: `EditEntry`'s arrow room shows only after the press that opens the entry, so its pictures are taken opened.
- [x] 1.2 Move the picture-and-words row of `FeedEntry.tsx` into `feed/entry/sentence/EntryHead.tsx` (`lead`, `parts`, `detail`, `spoken`, `onOpen`, `closes`, `mark`), with `ENTRY_SPACE` and `CLOSE_ROOM`, which `edit/EditEntry.tsx` and `edit/EditLine.tsx` then import from there; add `EntryHead.stories.tsx` showing it with and without a link and with a mark; verify `src/stories.test.ts` and `npm run check -w @grnyte/native` pass
- [x] 1.3 Give `EntryCard` an optional `ground`, and `theme/roles.ts` a `mixed(ground, tint, share)` in place of the private `washed` of `roles.test.ts`, with a test seen red first that mixes a color ending in its alpha; verify the existing `EntryCard` stories still render and a new story shows a tinted card
- [x] 1.4 Verify the feed is unchanged: the "after" screenshots of 1.1's stories are identical to the "before" ones (`magick compare` prints 0, the clock aside)

## 2. The row's words

- [x] 2.1 Add `notifications_rowUnread` ("Unread" / "Ungelesen") to `en.json` and `de.json`, sorted; verify the shared message test passes
- [x] 2.2 Write `inbox/row/words.test.ts` first and see it red: the sentence's parts (the actor and the named thing in bold, a missing actor's name waits, an anonymous sentence has no actor part), the second line (the region before the time only where the view has one, "2 hours ago" today and the time of day on an older day), the spoken row ("Unread" first only when unread), and the message of a gone thing per kind (route, block, area, ascent)
- [x] 2.3 Write `inbox/row/words.ts` with the `InboxRowView` type, on the feed's `SentencePart`, `partsOf`, `whenOf` and `spokenEntry`; verify 2.2 passes and that one mutation of each rule turns it red

## 3. The row

- [x] 3.1 Write `InboxLead.tsx`: a disc for a person, a symbol on a disc, a video's frame; verify in the stories of 3.4
- [x] 3.2 Take the link out of `PlaceItem` as `PlaceLink`, with an optional `leading` and `label` and a story of its own; verify the existing stories of places look the same
- [x] 3.3 Write `InboxAbout.tsx`: below a `RowLine`, `PlaceLink` for a thing that exists (an ascent with its `TypeBadge`), a trash symbol and the gray message for one that is gone; verify in the stories of 3.4
  - Apply note: an ascent's `label` is `spokenAscent` plus where it lies, when the row shows that, since `label` replaces the whole spoken text.
- [x] 3.4 Write `InboxRow.tsx` and `InboxRow.stories.tsx`, one story per state: a reply with a route, a mention with an area, a reaction on an ascent, a community favorite, a removal, a report, a role change, an accepted invitation, a ready video on a route, a ready video on a block, a ready video on an ascent, a comment on an entry about a member (no row), a deleted route, a name on its way, a reader in two regions, a long German sentence, an older day, unread beside read, and one that toggles unread by a press for the motion; verify each opens on the iPhone simulator
- [x] 3.5 Add `src/inbox/` to the layout list in `apps/native/AGENTS.md`, `src/inbox/**` to the paths of `apps/native/.claude/rules/guidebook.md`, and the research to `.agents/skills/ux-research/findings.md`; verify prettier passes on the first two and read the third once more, since prettier ignores it

## 4. Looking at it

- [x] 4.1 Screenshots of the stories on the iPhone simulator and the Android phone for the first look, with the list of differences from the PWA and the look question; posted in the thread before the code review
- [x] 4.2 Record unread turning read on both systems, with reduced motion too; verify the tint and the dot fade in place and jump under reduced motion
- [x] 4.3 Run `/grnyte-verify-native` over the stories, which stands in for the browser sizes of the sweep: dark mode, German, large text, landscape, tablet, VoiceOver and TalkBack reading "Unread" first, the contrast of the dot and the gray line on the tinted ground, errors and warnings
  - Apply note: driven on an iPhone (all of it) and the Android phone (light, dark, largest text, the tree TalkBack reads, the fade with and without animations). German and landscape on Android and the tablet go with the page, which gives the row its width: `[later] #2029`.

## 5. Verification sweep

- [x] 5.1 Over the touched paths: `npx prettier --write`, `npx eslint`, `npm run test:run -w @grnyte/native` for the touched tests, `npm run check -w @grnyte/native`, `npm run lint:duplication`, `npm run lint:unused`, `npm run lint:health`, each through the check slot where it is a full run
- [x] 5.2 `npx expo export --platform ios` and `android` from `apps/native` resolve every import
- [x] 5.3 Create the three follow-up issues of the cut with `npm run issues:followup -- 1284` (data, page, opening a notification), each with background, findings and what is to be done, and note them on #1284

## Discovered

- [x] The inbox has no row of the feed to give `PlaceItem`: its link is `PlaceLink`, and the symbol's disc is `Avatar` with an `icon` (both added to `x-paths`, with the two rule modules whose types narrow)
- [x] The three new or grown components trip the health lint by CRAP alone: marked as the feed's components are
