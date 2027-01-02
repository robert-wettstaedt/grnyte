---
name: ux-research
description: Research before native UI is designed or changed - what Apple's Human Interface Guidelines, Material 3 and Nielsen Norman Group say, how well-known apps solve the same problem, and which patterns are dark - and propose the best pattern for climbers. Use before building, sketching or proposing any look, control, screen or flow in apps/native, and whenever the user asks how other apps do something, what Apple, Google or NN/g recommend, what good UX or best practice is, or whether a pattern is common, good or dark, also when they only doubt a design ("is that good UX?").
---

# UX research

Most of what this app needs is a solved problem. Apple and Google describe how their systems expect it, and well-known
apps show what works in daily use. Find those solutions and pick the best one for climbers. Something of our own comes
only after none of them fits, and then say why each one failed.

**How much:** a small fix with no deviation ("Look first" in the root `AGENTS.md`) needs only steps 2 and 3 and the
table of the guidelines from "The proposal". Everything else takes all steps.

## Steps

1. **Name the problem without our words**: "empty an optional number", not "humidity field". List what makes our case
   different (offline, outdoors, one hand, entries that look alike).
2. **Read what is known.** `grep -r '^## ' findings/` beside this file lists the topics, one file each: read only
   those that fit. Look again when a finding is older than a year or carries the decision alone, because apps change.
   Then the decisions already made: the issue, pull request or file that the topic names, `.claude/rules/` in
   `apps/native`, your own issue and your memory. Do not research a settled question again, and do not offer what was
   ruled out. If the user asks about one anyway, or reports something that speaks against it, say first what was decided
   and what is new.
3. **Open the guidelines of both systems and Nielsen Norman Group.** The guidelines decide what feels native, NN/g says
   what works for people, so all three come before any other app.
   - Open the pages that touch the problem, not only the control's: also the pattern (entering data, feedback, loading,
     modality) and what it stands in (sheets, lists, toolbars). Two to five for each of the three are usually enough, so
     that there is room left for the apps.
   - **Apple:** add `.md` to the page's address for its text
     (`https://developer.apple.com/design/human-interface-guidelines/steppers.md`). Then look at its pictures in a
     browser.
   - **Material 3:** `m3.material.io`, never Material 1 or 2, in a browser: a plain fetch returns only the title. For a
     component open its overview, specs and guidelines, pictures included. The overview says when its look changed, and
     Compose can still default to the old one. For how Android itself behaves (back, layout, foldables), also
     `https://developer.android.com/design/ui/mobile`.
   - **Nielsen Norman Group:** search `site:nngroup.com` for the general problem and open the articles that fit. Much of
     it is about the web: say so where it matters.
   - Search summaries and memory do not count. Where one of the three says nothing on the problem, write that down too.
4. **Find out how other apps solve it**: about five, iPhone and Android both covered. An app counts only if its source
   shows or says something on the problem: if it does not open or is silent, try the next one. Stop after about ten
   tries, say plainly how many were of use, and suggest a device, or open it if they asked. Take the closest groups, for
   anything else the apps most like ours:

   | Problem                       | Start with                                                               |
   | ----------------------------- | ------------------------------------------------------------------------ |
   | map, places, search           | Apple Maps, Google Maps, Komoot, AllTrails                               |
   | feed, activities, profile     | Strava, Apple Journal, Untappd, Goodreads                                |
   | forms, dates, lists, settings | Apple Reminders, Contacts and Calendar, Google Calendar, Things, Todoist |
   | logging and ratings           | Strong, Bearable, Untappd, IMDb                                          |
   | climbing data                 | Mountain Project, theCrag, 27 Crags, KAYA                                |

   Sources are the maker's help pages, the pictures on the App Store and Google Play, the maker's design articles, and
   the app itself on a device (below). Roundups and blogs only lead to these. A store picture shows a look, never what a
   tap does.

5. **Add the specialists** where the problem is theirs: Baymard for forms, search, filters and lists (tested, but in
   online shops), the GOV.UK Design System for forms and error texts (web; some components have a "Research" part), and
   W3C's WCAG2Mobile (a draft) for touch targets, text and gestures.
6. **Check for dark patterns** (below).
7. **Propose** (below), then "Look first" applies. "Change nothing" is a valid answer and needs no sketch.
8. **Keep what was learned.** Add a new file `findings/<issue>-<topic>.md` in the pull request that uses it: the heading
   `## <Topic> (<month> <year>, #<issue>)`, or without an issue the pull request's number, as `PR #<n>` in the heading.
   Then what was found, its sources and how each app was checked: **used** on a device, seen in a **store picture**, or
   **read** in its help. A topic that has a file already is updated there. Never collect topics in one file or add an
   index: open pull requests would conflict there. Widen the change's `x-paths` for it. Without a pull request, put it
   into a comment on the issue, and without an issue leave it in the proposal. The decision itself goes where decisions
   go, not there.

`/deep-research` starts many agents. Use it only when the user asks for it, or suggest it when sources contradict each
other on a pattern the whole app will follow.

## Opening other apps on a device

The user decides when a device is used for this, the system's own apps included. A yes covers the question it was given
for, not the next one.

- **They asked**, by naming a device or with a question about other apps, such as "how do other apps do it?" or "check
  how Strava does it": open the apps. Nothing else shows what a tap does.
- **They did not ask**: the research is yours, comes with the task, or answers a question such as "is that good UX?".
  Public sources only. Name the app and the open question, suggest opening it, and go on with the rest.

Take the phone or simulator as `/grnyte-verify-native`, "Shared slots", says. A simulator has only Apple's own apps.
Others are on the phone, in the user's own accounts: use what is installed and signed in, save, post and send nothing,
leave what you opened as it was, and take no screenshot that shows personal content. Installing an app, signing in or
granting it a permission needs a question first.

## What counts as evidence

- Well-known apps that many people use daily. An unknown app proves nothing, and a popular one can be wrong too: say why
  the pattern works, not only who has it.
- Every claim has a link to a page that was opened. A search summary is not a source, and neither is memory: say "from
  memory" or leave it out.
- Say how each app was checked: read in its help, seen in a store picture, or used on a device.
- One vendor's rule is not "the standard", and a few apps are not "everyone". Say where the evidence is thin and what
  was not found.
- When guidelines and apps disagree, say so and name the deviation. The user chooses it, it never just happens.
- When the user doubts a finding, look again. Neither defend it nor give in without new evidence.

## Dark patterns

Ask of each pattern whom it serves: the climber, or our numbers? Drop one that hides the way out, costs or consequences,
preselects what people would not choose (sharing, notifications), shames or nags, makes undoing harder than doing, or
rewards streaks and risky climbing. The full list: https://www.deceptive.design/types. Where a well-known app does it,
name it as the example not to follow.

## The proposal

Short, with pictures or a sketch where looks matter:

1. The answer in one sentence.
2. **Guidelines:** a table with a row for each page opened: link, what it says on this problem, and where the design
   follows or differs. Apple, Material and NN/g each have a row, also when one says nothing. Further pages that say
   nothing share one line below. Without this table a design is not ready to build, small fixes included.
3. **Patterns:** the two or three best side by side: who uses it and how that was checked, what it does well for
   climbers, what speaks against it, effort and deviation ("Look first").
4. One recommendation with its reason, and what would change it.
5. What is not known, and the app worth trying on a device, as a question.
