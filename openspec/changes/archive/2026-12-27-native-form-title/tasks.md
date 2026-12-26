# Tasks

Paths are under `apps/native/src/`. The change starts from the ascent form's branch and is rebased once that is merged.

## 1. The title

- [x] 1.1 `forms/actions/bar.ts`, `FormBar.tsx`, `FormBar.android.tsx`: the bar shows the title, `shown` goes, `titleBelow`
      comes. On Android the title is 22 sp and regular, 12 dp after the button.
      `ascents/form/AscentNotes.tsx` drops `shown`.
- [x] 1.2 `forms/FormBody.tsx`, `FormBody.android.tsx`: `title` is optional, and nothing stands above the fields without a
      title and a line. A story shows the line alone.
- [x] 1.3 `forms/FormScreen.tsx`: the rule for large text on Android, and `action` is optional.
- [x] 1.4 i18n: `ascents_form_newTitle` in `en.json` ("New ascent") and `de.json` ("Neue Begehung").
- [x] 1.5 `ascents/form/AscentForm.tsx` and `AscentScreen.tsx` use it. `AscentScreen` goes through `FormScreen`,
      with `routes_notFound` as the line. `AscentFields.stories.tsx` shows the line without a title.
- [x] 1.6 `apps/native/AGENTS.md`: the rule about the title, with the length it assumes. The same line in
      `openspec/changes/add-native-app/design.md`, "Top bar".

## 2. Check

- [x] 2.1 iPhone, the smallest and a large one: German and English, light and dark, at the top and scrolled, the largest
      text, portrait and landscape. A word as the action has no form yet: with a local edit of the ascent form.
      Apply note: done on both, "Löschen" as the action included. The title is never cut.
- [x] 2.2 Android phone: the same. Set the number of the rule by the largest text size at which "Neue Begehung" fits.
      Apply note: the rule is `width < 145 + 180 * fontScale`. Seen uncut on 2026-12-26: 393 dp at 1.0, 1.3, 1.5 and 2.0,
      360 dp at 1.15 and 1.3, 320 dp at 1.0 and 1.15. Beside "Löschen" the title is cut at 360 dp and 1.15, so the first
      form with such an action needs a wider rule.
- [x] 2.3 A tablet, portrait and landscape.
      Apply note: seen on an iPad. Its notes page and a word as the action were not.
- [x] 2.4 VoiceOver's order from the accessibility tree, and TalkBack: the title is read when the form opens, and once.
      Apply note: TalkBack is done. It says the title as the form opens, then the close button. On iOS
      the tree holds it once, as a heading between the close button and the action. VoiceOver's speech was not heard.
- [x] 2.5 "Route not found", "Loading…", the notes page and a sign-in page, on both, also in the largest text.
      Apply note: done on both. "Loading…" was held with a local edit and seen on the iPhone only.
- [x] 2.6 A recording of opening, scrolling and going to the notes on both, with reduced motion too.
      Apply note: done. The form still slides in on both with animations switched off (#1585 has it for Android).
- [x] 2.7 Prettier, eslint, vitest, the typecheck, `lint:unused`, `lint:duplication`, `lint:health`.

## Discovered

- [x] `[later] #1594` The line above the ascent form's fields shows the route's grade as its badge, with the rating.
- [x] `[later] #1592` The other places that show a grade as plain text. The rule itself is in `apps/native/AGENTS.md` with this
      change.
- [x] `[blocks-PR]` iPhone: the notes page's back button showed the form's title, which this change put in the bar. The
      ascent form now asks for the plain arrow. Seen at normal and largest text.
- [x] `[blocks-PR]` iPhone: the form was white until the route was read, because nothing stood in it since the title moved
      to the bar. The line above the fields now starts empty instead of missing. Seen grey in both themes with the loading
      state held. For that half second the accessibility tree holds a header without a label, which is left as it is.
- [x] `[later] #1626` A missing route showed as a grey line in the form. The ascent form has the shared notice for it since.
- [x] `[blocks-PR]` iPhone: at the largest text the missing route's symbol ran into the title, which this change put in the
      bar. The notice now stands in a scroll view that keeps clear of the bar. Seen at normal and largest text, scrolled.
