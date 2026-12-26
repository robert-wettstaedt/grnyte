# Native reaction bar

## Why

Readers of the feed (#1316) congratulate each other with an emoji under a climb. The entries of #1575 show the climb, but not who
liked it, and offer no way to join in.

## What Changes

- A component `ReactionBar` in the app: one chip per emoji with its count, the reader's own one marked, and a button that offers 👍 👎 💪 🔥 🤔 and, behind a plus, all emoji.
- A tap on a chip gives or takes back that emoji. Choosing another one replaces the reader's own, because one person has one emoji per event.
- Holding a chip shows everyone who reacted and with what, in a sheet.
- Under the reader's own ascent the chips are only to read; a tap or a hold shows who it was.
- Every climb of an entry gets its own bar. In a session, a climb nobody reacted to shows the button only once it is open. An entry about a single
  climb always shows it.
- A component `Bubble`: the system's small surface above the part it belongs to, SwiftUI's popover on iOS, and Material's menu on Android.

## Non-goals

- Saving a reaction and showing it before the server answers (#1577). The component reports what was chosen.
- Comments and their count.
- Reactions on entries about places and photos (#1579). They use the same component.
- New copy: every text exists.

## Capabilities

### New Capabilities

None. No screen shows the bar yet, so the change skips specs; the page brings them.

### Modified Capabilities

None.

## Impact

- App: a new folder `src/feed/reaction`, a new pair in `src/ui/bubble`, `OpeningRow` in `src/ascents/row/opening`, and `Climb`, `AscentEntry`, `entity.ts` and `rules.ts` in `src/feed/ascent`.
- Web and shared: nothing changes. No URL, remote export or mutator changes.
- Builds on #1595, whose row gets a place at its end, and on the user row and the emoji sheet of this issue.
