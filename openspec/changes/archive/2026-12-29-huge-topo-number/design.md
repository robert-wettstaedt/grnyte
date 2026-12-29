# Design

## Context

See proposal.md, Why. Lines are read from synced rows and saved with the
`topos.saveLines` mutator. Every reader calls `convertPathToPoints` and drops an empty answer or draws nothing for it.

## Decisions

- **The limit sits in `convertPathToPoints`.** It is the one place all readers share, and it already answers `[]` for
  text it cannot read. A guard in the native drawing would leave the thumbnails and the tap search to cope with the number.
- **The limit is 100000, on the absolute value.** The two notations, fractions and photo pixels, are told apart only after
  parsing, so one limit serves both. A JPEG side ends at 65535 pixels. A fraction at the limit times a photo's width
  stays below 1e10, far from the 3.4e38 where a `float` ends; a line at the limit was drawn on an Android phone
  without a failure.
- **The server asks `convertPathToPoints` itself** through `z.refine`, beside the notation check. So the server and the
  apps cannot disagree on the limit. A second number in the pattern would be a copy. Blank text stays accepted, as today.
- **No migration.** A stored huge number shows no line. It counts as a line the editor cannot see, so a newly drawn line
  replaces it, which `lines.server.test.ts` already covers for unreadable text.
- **Library options checked.** `react-native-svg` has no setting for a lenient parser, and the exception is thrown in
  native code where no React error boundary catches it.

There is no new or moving interface, so no state change to animate.

## Risks / Trade-offs

- [The schema also refuses unreadable text it accepted before, such as `M0.1`] → No editor writes any: they store what
  `serializePoints` builds, which `convertPathToPoints` reads back.
