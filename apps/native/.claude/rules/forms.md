---
paths:
  - 'src/forms/**'
  - 'src/**/form/**'
  - 'src/app/(modals)/**'
  - 'src/areas/parking/**'
  - 'src/app/areas/*/parking/**'
  - 'src/auth/screens/**'
  - 'src/auth/ui/**'
  - 'src/ui/search/**'
  - 'src/map/explore/search/**'
  - 'src/feed/emoji/**'
  - 'modules/scroll-to-row/**'
---

# Forms

## The user's decisions

An exception needs their approval first.

- The action follows each system: iOS greys it out until the required fields are filled, Android never disables it
  and each empty field says it is required.
- Optional fields say "Optional", in every form of both apps: small and muted as the field's last line, below its
  text or its label. An error takes its place. The right edge is for one thing only, the field's own control, its
  value or the error icon. An optional line of text has a cross there while it is typed in, in place of the error
  icon. A field without a mark is required.
- What is optional can be emptied in one press. A page of a form has "Clear" as a word right before the checkmark
  (`StepBar`'s `onClear`, `null` while there is nothing to clear), only while it holds something, and asks nothing:
  leaving without the checkmark brings the value back. An empty version in a conflict reads "None".
- A grade, a rating, a number with a `step` and an optional date show only their value, or "Add" while empty, and are
  set in the sheet of `SheetField` (`fields/tapped/sheet/`), which has their "Clear" while an optional one has a value.
  A grade and a number stand between minus and plus (`StepValue`).
- A field keeps its place and its height whatever its value: in the sheet a grade's chip is as wide as the empty one, a
  rating keeps room for its longest hint. In large text, where there is no room to spare, both give way.
- Every field stands in a `FieldGroup`, up to three related ones joined and one alone in its own. A field with a
  conflict stands alone with its `ConflictField`. An error keeps the group's shape and only makes its field taller.
- A failure no field is to blame for is a small dialog. What a field can fix shows at the field, all at once, and the
  form scrolls to the first failing field, which takes the focus if it is typed in. A screen reader reads out any other.
  On an iPhone in landscape the error stands beside the label, clear of the keyboard.
- The title stands in the top bar, and a line about the form above the fields. An action that saves is
  a checkmark there on both platforms, and a screen reader reads its word. The move page (`src/move/`) has a button at the
  bottom instead, which names the destination (the user's choice, for a page whose action needs its target named). Android's bar has room for about 20
  characters beside it on a phone 360 dp wide, and fewer beside a word. In large text or a narrow window the title moves
  above the fields (`useTitleBelow` in `forms/actions/bar.ts`, on a page with "Clear" earlier); a longer title or an
  action with a word needs that rule checked on a device again.
- A later page of a form is left by an X on iOS and the back arrow on Android, as in the systems' calendars.
  The parking form's path page has the system's back button on iOS: it is a second step, not a page of one value.
- Every text field has a visible label above it and a placeholder in the muted color: an example value where
  one helps (`you@example.com`, `12345678`), else a short prompt ("Your password"). The placeholder never carries
  a rule or the only name of the field, because it is gone once someone types; a rule goes in the hint below.

## Building one

- A form is a modal in `src/app/(modals)/`, one with steps a folder with its own stack, and its page is `FormScreen`.
  Links open a form's first step only: a later step has no Cancel.
- `useLeaveGuard(dirty)` is called where the form's values live: the page itself, or the steps' `_layout.tsx`, so it
  covers every step. A page that edits one value keeps it to itself until Done and has a guard of its own: `StepBar`,
  or `TextStep` for a long text. `useOpenStep` opens it.
- A form about a row of the device reads it with `useFormRow`, and shows `FormWaiting` until it is there and
  `FormNotice` when there is no form to show. What it is about, such as a route, is its `about`, a card above the
  fields.
- An edit form has `values` only once its `state` is `ready`. Before that there are none: never stand in an empty one,
  which reads as a row that is empty. Its later pages draw nothing without them.
- It saves through `useQueuedSave` and `saveQueued`. Only a write that the PWA sends online only too takes
  `useServerSave` (`server/`) with `useSignedIn().write`: it waits for the server, answers "no connection" at once and
  keeps nothing on the device. `save` passes on what `write` answered; `onSaved` gets the server's data and closes the
  form. A key in the args, such as a `uuid`, is made once per form, never per press: a press after no answer is then
  the same write and applies once.
- Fields come from `fields/`. `ChoiceField` is for two or three short options side by side, `MenuField` for every
  other choice. Rows that are chosen beside others take `selectable` (`tags/`), in the map's filter too. Related
  fields that share a card until one of them has a conflict go into `FieldCards`.
- Not `@expo/ui`'s shared `Picker`, which hides its value from VoiceOver: `usePickerRow`
  (`src/map/explore/filter/rows/`).
- An edit form takes its conflicts from `useEditForm`, as `EditSteps` does; one for a name and a description is built
  on `edit/`. It names its `lists`, which are taken over entry by entry, and a page or a sheet of a field that keeps a
  draft calls `useEntering`, so that its field waits until the draft is done.
- For a form that opens a refused write, `openHref` (`src/ui/refusals/`) has to name the write; the form gets its id
  as `restore`. An edit form wraps its read in `withRefused` and hands the `refused` it answers to `useEditForm`. A
  form for something new reads it with `readRefused` and holds its values and save in `useNewForm` (`add/`).

## Text, focus and the keyboard

- A text field is uncontrolled (`defaultValue`), and its return key submits the field's own text: under a slow JS
  thread a controlled field drops typed characters, and state misses the last keys before return. React Native's
  `TextInput` writes `defaultValue` again when its color or text size changes: pass the current text then. Android does
  it before the app renders, so there pass the current text always.
- Android's window does not shrink for the keyboard. `FormBody` makes the room; elsewhere take `useKeyboardOverlap`, since
  `KeyboardAvoidingView` misses a keyboard that is already open when the page appears. On iOS the SwiftUI form keeps the
  focused field visible, and that view only lifts what a page pins to the bottom.
- A new kind of row needs `id(name)` on its outermost view, on the button where it is one, and on Android
  `useRow(name)` as the ref of its outermost view (`fields/check/rows.android.ts`), or the form cannot scroll to it.
  Expo UI's `scrollPosition` does nothing on a SwiftUI `Form`: `modules/scroll-to-row` does it.
  On iOS that view also takes `key={useRowKey(failed)}` (`fields/tapped/`), or a row refused out of view keeps its old
  height. Not one that is typed in: it would lose the keyboard, and `TextField` keeps no height.
- A modifier that comes and goes on a SwiftUI field makes it a new field, which closes the keyboard: keep it in the list
  and change its value.
- A field that keeps the focus behind a sheet or a dialog pulls its form back to itself. `Keyboard.dismiss()` before
  opening takes the focus, also from Expo UI's fields. `useSheet`, `Sheet`, `confirm` and `useOpenStep` do it; a sheet
  that is a route does not.
- A scroll view under a native iOS bar needs `scrollToOverflowEnabled`: React Native clamps the scroll to a focused
  field without counting the bar, and the field's label ends up behind it.
- TalkBack reads a filled text field's text in place of its `accessibilityLabel`. Tie the visible label to the
  input as well: `nativeID` on the label, `accessibilityLabelledBy` on the input.
