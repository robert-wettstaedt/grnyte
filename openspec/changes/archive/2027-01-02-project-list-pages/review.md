# Plan review

Status: clean (2027-01-02)

- Round 1: snapshot `f89a2cb0846a5b56f996a45b6eeb39deb501cff5`
- Round 2: snapshot `fcadddf59bd20768caf3d22e46472ac776becda6`

## Paraphrases

Round 1, reader:

- What this proposes: "Show all" under the profile's open and completed projects opens a page for that list. It is built from the existing
  `RouteListPage`, with session counts, the climber's own type icons and the shared order menu. A new rule, `derivedState`, keeps placeholders up until
  the whole logbook is on the device, so a sent route never shows as open. An empty list gets a notice and the page stays open. The order modules move
  to a subfolder and the `profile-route-list` stub goes.
- How the existing system works: the profile derives both project lists from the logbook's days (`useLogbook`, `projectsOf`). It shows six of each, in
  one app-wide order. `RouteListPage` already draws the full page for other profile lists: title, count, rows, placeholders, notices and motion.
  `rowsState` shows rows as soon as any exist, whatever else is missing, which is wrong for a list derived from the whole logbook.

Round 2, reader:

- What this proposes: "Show all" under the profile's open and completed projects gets a destination: one page per list, at its own route, showing every
  project with its session count and the climber's type icon. Both pages are one thin component over the existing list page, and share the profile's
  single order setting through the same menu. A project list is a conclusion from the whole logbook, so the page holds placeholders (or "Not
  downloaded", or an error) until nothing is missing. A page whose list is empty explains itself and stays open.
- How the existing system works: the profile tab reads the logbook from synced tables on the device and derives open and completed projects, six per
  section, in one app-wide order. A shared `RouteListPage` already draws title, count, rows, placeholders, notices and motion for other profile lists.
  `rowsState` prefers rows that are present over anything missing, which suits the days but not lists derived from them. The "Show all" row is a
  registered stub in `ui/gaps.ts`.

## Claims

Round 1, grounding: every claim about existing code holds, none is contradicted.

## Findings

| #   | raised by         | file:line         | severity   | claim                                                                                                  | status     | reason                                                                                         |
| --- | ----------------- | ----------------- | ---------- | ------------------------------------------------------------------------------------------------------ | ---------- | ---------------------------------------------------------------------------------------------- |
| P1  | grounding         | tasks.md:13       | major      | 1.2 has no check and does not name the field; the page could take `state` and show sent routes as open | fixed      | field named, check added                                                                       |
| P2  | grounding         | tasks.md:20       | major      | 2.2 does not say that its files are created                                                            | fixed      | "Create", with paths                                                                           |
| P3  | grounding         | tasks.md:18,22,23 | apply-note | 2.1, 2.3 and 2.4 have no check of their own                                                            | fixed      | checks added                                                                                   |
| P4  | grounding         | tasks.md:14,20    | apply-note | 1.3 and 2.2 hold more than one edit                                                                    | rejected   | each is one reviewable step: the two routes are one line each and do not work without the page |
| P5  | reader            | tasks.md:18       | apply-note | the texts could promise a completed project for any send                                               | apply-note | under 2.1                                                                                      |
| P6  | reader            | design.md, 3      | apply-note | an open menu may close when the logbook arrives                                                        | apply-note | under 3.4                                                                                      |
| P7  | grounding, reader | tasks.md:15       | apply-note | 1.2's device check needs the page of 2.2                                                               | apply-note | under 1.2                                                                                      |
