# Design

## Context

See proposal.md, Why. Lines come from synced rows and are saved with the `topos.saveLines` mutator. Every reader calls
`convertPathToPoints` and drops an empty answer. The mutator's schema refuses text for which that function answers no
points.

## Decisions

- **The limit sits in `convertPathToPoints`, before the text is split.** All readers and the server's check share it, so
  they cannot disagree. A second limit in the schema would be a copy.
- **The server's check lets only an empty text past the reader.** Today it lets any text of spaces past, so megabytes of
  spaces could still be stored. No editor writes spaces: `serializePoints` answers an empty text for no points.
- **It counts characters, not points.** The check then costs nothing for a text of any size, and it also bounds the
  points. The reader takes a missing number for 0, so the shortest point is `M,`, three characters with its space, and
  1,000 characters hold 333 points at most. Those all lie on one spot. A line that moves back and forth
  (`L, L,1`) holds 286, one from corner to corner (`L, L1,1`) 250.
- **1,000 characters.** The longest line in production has 154. A point from the editor takes at most 17 characters
  (`L0.12345,0.12345` and a space), so a line drawn by hand may have about 58 points. On the other side stands the
  dashed line, which the feed draws where a line was before an edit: its cost grows with the points and their
  distance. In a CoreGraphics program, a dashed stroke from corner to corner took 12 seconds with 500 points and 1.3 with 200. A limit of 2,000, which the first review round looked at, would have let the first of them through.
- **The `Math.max(...points)` calls stay.** With at most 333 points they are far from the 100,000 where they throw.
- **No migration.** A stored long line counts as one the editor cannot see, so a newly drawn line replaces it, which
  `lines.server.test.ts` already covers for unreadable text.
- **A story instead of the running app** for the checks: the change adds no interface, and such a line must not be
  written to the shared development database.

There is no new or moving interface, so no state change to animate.

## Risks / Trade-offs

- [A crafted line within the limit still stalls the feed for a few seconds] → Accepted: it ends, and the next lower limit
  would come close to real lines.
- [Someone draws more than about 58 points on one line] → The save is refused and the editor keeps the drawing. If an
  older tab queued it before the deploy, reopening it shows no line, and saving then erases the line that was stored. No
  such line is known: production holds at most 154 characters.
