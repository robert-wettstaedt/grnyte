# Design

## Guidelines opened

| Page                                                                                      | What it says                                                                                            | This design                                                            |
| ----------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------- |
| [Material 3, Dialogs, guidelines](https://m3.material.io/components/dialogs/guidelines)   | A full-screen dialog's headline stands in the app bar. Shorten it, and put a long one above the content | As it says                                                             |
| [Material 3, Dialogs, specs](https://m3.material.io/components/dialogs/specs)             | The headline is aligned to the start                                                                    | As it says: the toolbar's default                                      |
| [Material 3, App bars, guidelines](https://m3.material.io/components/app-bars/guidelines) | Never wrap or cut a small bar's headline. Title large                                                   | As it says at every text size, by the rule for large text below        |
| [HIG, Toolbars](https://developer.apple.com/design/human-interface-guidelines/toolbars)   | A short title, under 15 characters                                                                      | "Neue Begehung" has 13. Later titles may have a few more and still fit |
| [HIG, Modality](https://developer.apple.com/design/human-interface-guidelines/modality)   | A title names the modal's task                                                                          | As it says                                                             |

## Checked before building

| Option                                    | Result                                                                                  |
| ----------------------------------------- | --------------------------------------------------------------------------------------- |
| The native stack's `headerTitle`          | Taken: the system's own title on both, already set by `FormBar`                         |
| Expo UI's `TopAppBar` (Compose)           | The small bar only, outside the stack's header. No gain over the stack's title          |
| A title that moves into the bar (Android) | Material's flexible bar. Neither the stack nor Expo UI has it, and the bar starts empty |

## Decisions

- This replaces the maintainer's earlier decision that the title stands above the fields (`apps/native/AGENTS.md`, "Forms"; the
  design of `add-native-app`, "Top bar"). The maintainer approved the bar for both systems on #1591, and later, from a
  sketch, the short texts and the rule for large text on Android.
- `FormBar` sets `headerTitle` to the title. The one exception is Android at a large text size: `FormScreen` then gives the
  title to `FormBody` and leaves the bar's empty. The bar needs to know, so `Bar` gets `titleBelow`, which only
  `FormScreen` sets. The notes page sets the bar itself: "Notizen" beside "Fertig" is short enough to stay there.
- `AscentScreen` goes through `FormScreen` while it loads, so the title stands in one place from the
  first frame. `action` of `FormScreen` becomes optional for that, as `FormBar`'s is. `useFormCheck` keeps its types, because the
  sign-in pages read the action it returns: `FormScreen` gives it an empty one.
- The rule is `width < 145 + 180 * fontScale` on Android. The close button, the insets and the action's padding take about
  140 dp at every text size; "Neue Begehung" (155 dp) and the word "Log" (24 dp) grow. Measured on a phone on 2026-12-26: at
  size 1.0 the bar needs about 320 dp, so a window of 320 dp has room only for smaller text. From Android 14 large
  text grows less than its factor, and the title still fit at 1.3 on 360 dp and 1.5 on 393 dp. The rule counts the full
  factor, as older versions draw it, and moves the title a step early there. It does not measure the title, so `apps/native/AGENTS.md` says how long a
  title and its action may be, and that a longer pair needs the check again. iOS holds its bar title at one size and needs
  no rule.
- `title` of `Body` becomes optional. The sign-in pages and the stories still pass one. On iOS the section above the
  fields, which holds title and line, is left out when there is neither.
- `RouteNotFound` keeps its notice, which says that the route is missing, and the bar names the form. Otherwise both would
  say the same.
- Subtracted first: `shown`, and the bar and body that `AscentScreen` puts together itself.
- No new test: the rule is one comparison, and components are checked on devices (`apps/native/AGENTS.md`, "Commands").
- The Android title takes Material's title large: 22 sp, regular, in `headerTitleStyle`. The stack's own is 20 sp and medium.
  The button before it gets the 12 dp that `backBar.android.tsx` and `SheetBar.android.tsx` give theirs, because the stack
  leaves no room between them.

## State changes the reader sees

| Change                                       | How it moves                                                                                           |
| -------------------------------------------- | ------------------------------------------------------------------------------------------------------ |
| The title comes with the page                | The system's own: with the modal, or the stack's push                                                  |
| The fields scroll under the bar              | The title stands still. The fields fade under the bar on iOS 26 and later, as before                   |
| The title moves between the bar and the page | No motion: it happens only while the phone turns or the text size changes, which redraw the whole page |
| "Loading…" appears, or the missing route     | No motion, as before: a line of text, or the notice, on an otherwise empty page                        |
