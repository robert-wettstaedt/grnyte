# One card for the whole feed entry

## Why

In the native feed the box starts below the sentence, so who did it and the reactions float beside what they belong to, and
everything stands on one shade (#1918). The web's feed has one card per entry. This is the first part of the new feed look
chosen in #1899; #1919, #1920 and #1921 build on it.

## What Changes

- One card holds a whole entry: the sentence and the time, photos, rows, "Show changes" and the reactions. The box around the
  rows goes, so no box stands in another. A thin line parts the rows, on both systems.
- The page behind the cards has another shade: Apple's grouped background with white cards, and in Material a surface
  container with lighter cards. In dark mode the cards are the lighter ones too. A card has no border and no shadow.
- The claim is a slim tinted strip along the top edge of its card. Photos always stand above the rows, also under a claim.
- The reactions stand at the right inside the card, at its end. In a session each ascent keeps its own.
- An edit nobody reacted to stays one small gray line, on the page between the cards. Opened, it is a card.
- Without cards to part, the lines between entries go.
- While the feed loads, its placeholders stand in cards.

No new copy, URL, remote function or table, so nothing is client-breaking.

## Capabilities

### New Capabilities

- `interface/native-feed-entries`: how the native feed shows one entry: what its card holds, what stands on the page instead,
  and what moves.

### Modified Capabilities

None.

## Non-goals

- Photos and maps up to the edges of the card (#1919), how an edit grows into its card (#1920), and the note and the photos
  in the row of an ascent (#1921).
- What the feed shows, groups or counts, and the shape of reactions one can only read (#1890).
- The rows of a route's ascents and of a logbook, which share the row that opens in place: they look as before.
- A button for comments. The place at the end of the card has room for it.

## Impact

`apps/native` only: the entries, rows and list in `feed/`, the shared row in `ascents/row/opening/`, one role in `theme/roles.ts`
and the colors of a card in `ui/group.ts`.
