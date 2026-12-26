# Design

## Context

- `eventCard(group, currentUserFk)` (`packages/shared/src/entities/feed/event/card/card.ts`) decides what an entry says:
  `headline` (a message key and its parameters), `actor`, `entityName`, `climberName`, `summary` (message
  keys or plain text), `climbedAt` and `createdAt`. The frame draws exactly these fields.
- German puts the participle after the object, so a sentence is one message with `{actor}`, `{name}` and `{climber}` in
  it. The web resolves it with marks in their place and cuts it there: `splitMessage` in
  `apps/web/src/lib/ui/i18n/message.ts`, tested in `message.test.ts` beside it.
- The web's mapper puts the right word into the actor's name: "Deleted user" for a deleted account, "Someone" for a former
  member, both with `id: null` (`toActor`). An empty name is one that is still on its way. The climber's name gets no such
  word: a former member's stays empty for good (`mapper.ts` passes `ascent.author?.username`). The app has no feed mapper
  yet, #1577 builds it.
- The app has the parts: `profile/Avatar.tsx` (40 in a row, a placeholder for `undefined`), `loading/LoadingText.tsx` (a
  bar in the line's own height), `i18n/ago.ts` (`useNow`, one clock per list), `ui/group.ts` (`GROUP.margin`, and
  `SEPARATOR`, the iOS hairline), `theme/useTheme.ts`.
- The ascent row (`ascents/row/AscentRow.tsx`) settled the sizes: avatar 40, gap 12, name 16/22 at weight 600, second
  line 13/18 in the muted color.

## Checked before building by hand

| Option                                              | Why it is not used                                                                                                                                                                                                                      |
| --------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Expo UI `List` with `List.ForEach`, or `FieldGroup` | The whole list has to live in its own native host, and it draws our images and Markdown only through a hosted view per row, which the ascents and photos inside an entry need. The ascent row was built in React Native for this reason |
| Expo UI `ListItem` on Android                       | Same host. React Native views can be put into its slots one by one, but then every entry holds several hosts, only to lay out one avatar and two texts                                                                                  |
| React Native `Text` with nested `Text`              | Used: bold names inside a wrapping sentence are the system's own text layout on both platforms                                                                                                                                          |

How the entries scroll is the page's decision (#1578). The frame is a plain view and works in any list.

## Decisions

1. **Shape of `FeedEntry`.** `feed/entry/FeedEntry.tsx` takes `view` (a `Pick` of the shared `EventCardView` with the
   fields above), `now`, `last`, `onPerson?` and `children`. The list hands `now` in, so one clock serves all entries.
2. **Sentence.** `feed/entry/Sentence.tsx` draws the segments as nested `Text`, names at weight 600. Nothing is cut off:
   a long name wraps. The cut itself is a pure function in the shared library, `splitSentence(resolve, parts)`, where
   `resolve` receives the marked parameters. Web and app pass their own Paraglide lookup. The web's `splitMessage` keeps
   its name and signature and calls it.
3. **Where it lives.** `packages/shared/src/i18n` holds seven modules, the limit. `messages.ts` (the key type, imported in
   three places) moves to `i18n/message/key.ts`, and the cut becomes `i18n/message/sentence.ts` beside it.
4. **Lookup by key.** The app gets `i18n/byKey.ts`: `messageByKey(key, params)` over `src/paraglide/messages`. Unlike the
   web's it has no fallback for unknown keys: `MessageKey` is the catalogue's own union, and both come from the same file.
5. **Missing names.** The frame draws the name it is given, and knows two ways of having none:
   - A person the sentence names (`{actor}`, `{climber}`, or `{name}` where a role changed or a member was removed) has an empty name, so it is on its way: one bar stands in for
     the sentence, because a sentence without its subject reads wrong. The second line stays. A sentence that names
     nobody ("You joined") is never replaced. The avatar shows its placeholder whenever the actor's name is empty.
   - The thing has no name (`entityName` missing, which is always for good): "Unnamed" (`common_unnamed`) in the muted color, at normal weight.

   With `actor.id` null, or while the name is on its way, the avatar is no link.

   So that a bar never stays for good, the app's mapper has to fill an empty name of the actor, the climber or such a member with "Someone" (the actor
   with `id: null`) once all members have synced. Until then it passes the member with an empty name, never without the
   entity: the shared card would show the new role as a name instead. That is a requirement on #1577, noted there.

6. **Second line.** `feed/entry/words.ts` joins the summary, "Climbed on ..." and the time with " · ". The time ends the
   line, so a long sentence keeps the full width. The time comes from `timeAgo`, the climbing date from `dayDate` (both new in `i18n/ago.ts`, over the shared formats), because it is a calendar date stored in UTC.
7. **Between entries.** iOS: `SEPARATOR` with both insets at 0 below each entry but the last. Android: 24 of space, no line. The
   content of an entry starts at the page's margin of 16, and the text beside the avatar at 68.
8. **Screen readers.** Sentence and second line are one element, read as one text. The avatar is a separate link with
   the person's name when a tap leads somewhere, otherwise it is hidden. Its touch area is at least 44 (iOS) and 48
   (Android). While the sentence is a bar, the entry reads only its second line.
9. **Large text.** The avatar keeps its size and stays beside the text at every size: only the text wraps.
10. **Wide windows.** The entry fills the width it is given. How wide a column of entries gets on a tablet or in landscape
    is the page's decision; the stories are checked there for safe areas and wrapping only.

## Tests first, and what goes

Tested at two seams: `splitSentence` (word order, repeated and missing names) and `words.ts` (which sentences wait, what an
unnamed thing reads, the second line). How the entry looks is checked in Storybook. The web's own mark and segment type are
deleted when the cut moves; nothing else here is dead code.

## What a person can see change

| Change                                                | How it moves                                                                                                                                  |
| ----------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------- |
| A person's name arrives                               | The bar is replaced at once, as in the ascent row. Bar and first line have the same height; a sentence of two lines pushes the rest down once |
| The time goes from "2 minutes ago" to "3 minutes ago" | At once: text that counts does not animate                                                                                                    |
| The avatar is pressed                                 | Dims to 60 % while the finger is down, as the name does in the ascent row                                                                     |
| An entry appears or leaves                            | Belongs to the page (#1578)                                                                                                                   |

Nothing here moves, so reduced motion changes nothing.

## Guidelines

Pages opened on 2026-12-26:

| Page                                                                                                                                    | What it says                                                                       | Here                                                                                     |
| --------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------- |
| [Apple, Layout](https://developer.apple.com/design/human-interface-guidelines/layout)                                                   | Group with space, shapes or separator lines                                        | Follows: a line between entries                                                          |
| [Apple, Lists and tables](https://developer.apple.com/design/human-interface-guidelines/lists-and-tables)                               | Rows suit short text; for large images or very different sizes use another view    | Follows: an entry is no row of a grouped list, and what stands inside gets its own room  |
| [Apple, Typography](https://developer.apple.com/design/human-interface-guidelines/typography)                                           | 17 by default, at least 11                                                         | Differs: 16 and 13, as in the ascent row                                                 |
| [Material, Lists overview](https://m3.material.io/components/lists/overview) and [specs](https://m3.material.io/components/lists/specs) | Avatar leading, 16 from the edge; from three lines on everything aligns to the top | Follows; aligned to the top at every length, so the avatar does not jump between entries |
| [Material, Lists guidelines](https://m3.material.io/components/lists/guidelines)                                                        | A date is trailing text; label text is brief                                       | Differs: the time ends the second line, so that the sentence keeps its width             |
| [Material, Divider](https://m3.material.io/components/divider/guidelines)                                                               | Space alone is fine between items of the same form; lines sparingly                | Follows: space only on Android                                                           |

## Compared with the web's card

| Web                                        | App                                                                           |                                                                       |
| ------------------------------------------ | ----------------------------------------------------------------------------- | --------------------------------------------------------------------- |
| A box around every entry                   | Open entries                                                                  | On purpose, chosen from the sketch                                    |
| Avatar 34, sentence 14                     | Avatar 40, sentence 16                                                        | On purpose, as in the ascent row                                      |
| The time stands at the end of the header   | At the end of the second line                                                 | On purpose, see above                                                 |
| Your own avatar reads "Me"                 | Your letter, as everywhere in the app                                         | On purpose                                                            |
| A deleted account has a grey figure        | The first letter of the word that stands for the person, as in the ascent row | On purpose                                                            |
| A missing name pulses inside the sentence  | One bar for the whole sentence                                                | On purpose: a nested `Text` is no view, so it cannot pulse on its own |
| "Unnamed" in italics                       | Muted, upright                                                                | On purpose                                                            |
| Reactions, changes, media, rows, the claim | Missing                                                                       | Open: #1575, #1576, #1579, #1580                                      |

## Risks

- `m[key]` needs every message in the bundle. Metro keeps unused exports anyway (Expo's tree shaking is off by default and
  not switched on here), so nothing grows today.
