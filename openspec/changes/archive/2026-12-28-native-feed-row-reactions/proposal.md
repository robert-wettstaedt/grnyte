# One set of reactions per row

## Why

A reaction belongs to an event. A row of the feed can speak for several: a route that was added and edited later, a climb and its photo. Each brings its own reactions, so the row shows two sets below each other, and nothing says what each is for.

## What Changes

- A row has one set. It counts every reaction to the events the row is about, and somebody who gave the same emoji to two of them counts once.
- A new reaction goes to the first event, as today. The reader holds one emoji per row: choosing another, or taking it back, also clears theirs from the row's other events.
- `RowBars` goes, and with it `others` in `RowsEntry`, `Climb` and `PlaceItem`: a row has one `ReactionBar`.

How it is built:

- `joinBars` in `packages/shared/src/entities/feed/event/card/joinBars.ts` takes the card `eventCard` made, its group and the reader, and gives each row one bar. The bar keeps the first event's id, so an open bubble stays open and a tap still names one event. `alsoOn` lists the later events. Their reactions come before the first event's, so that a new one stands at the end, where the tap had drawn it.
  `eventCard` stays as it is, because the web's cards use it.
- `viewOf` in the app calls it. `useFeed` looks up the tapped bar's `alsoOn` and hands it on to `saveReaction`, which first holds the emoji on the first event and then clears the others. If queueing stops halfway, there is a reaction too many, never one too few.
- An entry without rows keeps a bar per event: its events are not about one row.

What the person can see change:

| Change                                                      | How it moves                                                                          |
| ----------------------------------------------------------- | ------------------------------------------------------------------------------------- |
| A reaction to any event of the row arrives, changes or goes | As in every set today: the chip fades, the others move with the spring. No new motion |
| The second set of today                                     | It is not drawn any more, so nothing moves                                            |

With reduced motion as today, because `ReactionBar` stays as it is.

Known and accepted: a reader who gave two different emojis to two events of a row sees both as theirs until the next tap, which leaves one or none.

## Impact

- Native feed only. No change to the server, the sync, the queue or the web.
- Checked before building: grouping on the server (its window is 15 minutes, photos are events of their own, a climb corrected hours later joins its session), so it cannot replace the rule in the app.
