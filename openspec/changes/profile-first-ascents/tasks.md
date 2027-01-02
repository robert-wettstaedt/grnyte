# Tasks

Components have no runner: rules get Node tests that are seen red first, and the look is checked in Storybook and on devices.

## 1. The section

- [x] 1.1 Move `profile/routes/firstAscents.ts`, its test and `useFirstAscents.ts` to `profile/routes/firstAscents/` and change the
      imports. Verify: the native tests and the type check.
- [x] 1.2 Create `profile/routes/firstAscents/section.ts`, test first: `shownOf` for every row of the design's rule (logbook not
      whole; ids loading, loading after `failed`, empty, not downloaded, failed; rows failed with and without a row; settled
      without a row), `placeLine` with a year, without one and for a route without a place, and `pending`.
  - Apply note: also test rows loading after `failed` (still `failed`), and `pending` false after `failed` (P14, P15).
- [x] 1.3 i18n: add `profile_firstAscentsFailed` ("First ascents didn’t load" / "Erstbegehungen wurden nicht geladen") to `en.json`
      and `de.json`, sorted. Verify: the test of the message catalogue.
- [x] 1.4 Create `FirstAscentSection.tsx`, drawing only, with stories: routes, more than six, loading, failed, long German names.
      Verify: each story in Storybook on the iPhone simulator.
- [x] 1.5 `AscentList`: the footer shows below a notice, which then takes only its own room. Story with a notice and a part.
      Verify: the stories of a route's ascents and of the logbook's notices as on `develop`.
- [x] 1.6 Update "Content notice" in `ui/README.md`. Verify: read against 1.5.
- [x] 1.7 Create `useFirstAscentSection.tsx` and wire `app/(tabs)/profile/index.tsx`: its parts after the projects', the project
      sections only while the logbook has rows, `loading` while `pending`, "Show all" pushing `/profile/list/first-ascents`.
      Verify: `npm run lint:unused`, and on the simulator the section shows for a test account with first ascents.
- [x] 1.8 `app/(tabs)/profile/list/first-ascents.tsx`: `detailOf={placeLine(routes)}`. Verify on the simulator: the page's rows say
      the year as the card's do.
- [x] 1.9 Add the section to `apps/native/.claude/rules/guidebook.md`. Verify: read against the code.
- [x] 1.10 Create `.agents/skills/ux-research/findings/1851-failed-or-empty-part-of-a-page.md` with the research of the design.
      Verify: every link in it was opened.

## 2. Check

- [x] 2.1 First look: every state (routes, more than six, loading, failed, a person without ascents) on iPhone and Android, posted
      with the differences from the PWA and the questions (year, failed note, no section when empty, hidden below a failed logbook).
- [ ] 2.2 The list matches the web profile of the same account, also for a person without ascents.
- [ ] 2.3 On a device: a person without ascents sees placeholders, then the invitation and the section together, without a jump;
      "Retry" keeps the note until the read has ended; deleting the last ascent leaves no project section below the invitation once it has faded. Try "Retry" on an account without ascents too.
- [ ] 2.4 `/grnyte-verify-native` as far as the change needs it: light and dark, English and German, largest text, VoiceOver,
      reduced motion, the four layouts with a screenshot each, the foldable's outer screen. Android on the phone, or skipped with
      the reason in the pull request if every point of the project's rule holds.
- [x] 2.5 Over the touched paths: prettier, eslint, vitest in `apps/native`, `npm run check -w @grnyte/native`, `lint:unused`,
      `lint:duplication`, `lint:health`. Driving at 375x667 and 1280x800 does not apply: there is no web page in this change.
- [x] 2.6 Create the follow-up issue with `npm run issues:followup`: a project section that cannot be read says so too (#2105).
- [x] 2.7 `/review-loop +thermo`, then the pull request.
