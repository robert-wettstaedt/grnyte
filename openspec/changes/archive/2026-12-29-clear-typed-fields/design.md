# Design

Native paths are under `apps/native/src/`.

## Context

The three pages with a long text share `TextStep`. Tags and first ascensionists have their own steps in `route/form/steps/`, and all five use `StepBar`, which stands on `FormBar`. A page keeps its value to itself until the checkmark, and `useLeaveGuard` asks before a change is dropped. The names and the plain year are `TextField` (`PlainNumber` passes its props on). No reads or writes change: the fields call the form's `onChange` as before, and an empty value is already a valid one for each.

## Guidelines

| Page                                                                                            | What it says here                                                                      |
| ----------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------- |
| [Apple, text fields](https://developer.apple.com/design/human-interface-guidelines/text-fields) | A clear button at the end of a field                                                   |
| [Apple, toolbars](https://developer.apple.com/design/human-interface-guidelines/toolbars)       | The left is for back and close, the main action at the right, words apart from symbols |
| [Material, text fields](https://m3.material.io/components/text-fields/guidelines)               | A clear icon at the end of a field                                                     |
| [Material, app bars](https://m3.material.io/components/app-bars/guidelines)                     | Icons at the end of the bar, one of them filled, and a title that is not cut           |

Effort small to medium. Deviation: none on iPhone, some on Android, where the bar has a word instead of an icon. A second cross there would read as "close", and the sheets of #1867 say "Clear" too. The maintainer saw both systems and the differences to the web, and agreed to the word, its place and the cross on 2026-12-29.

## Decisions

### The cross belongs to the field

`TextField` and its Android twin draw it for `optional` fields that hide nothing and have no large style of their own. Expo UI has no clear button for its SwiftUI field, so iOS gets a plain `Button` with the system's `xmark.circle.fill` and a touch area of 44 points. Android uses Material's `TrailingIcon`. On both systems its place is always kept: the text keeps its width, and on Android a slot that is added later never shows.

`useField.clear` tells the form at once and writes the empty text into the native field the way another version is written (`useVersion`). A key that was typed into the old text can arrive in between, and would bring that text back into the form: it is ignored until the write has landed, and the form then takes over what the field holds. While another version is still on its way into the field it does nothing, as a key does (`isLate`).

On Android the cross takes the place of the error icon while the field is typed in. The color and the text still say what is wrong.

### "Clear" belongs to the bar

`Bar.onClear` is `null` while there is nothing to clear, and left out where there never is. On iPhone the button is there only while it can clear, and it has a background of its own, so that it does not merge with the checkmark. It stands on the right because the close button has the left. That differs from the sheets of #1867, whose close button is on the right.

The text area writes only its first `value` into the native view, so `TextPage` gets a `clearing` handle that empties the view itself and keeps the focus. Tags and first ascensionists set their list to empty.

There is no question before clearing: leaving the page without the checkmark brings the old value back.

Not taken: a cross inside the long text (it would lie over the text), a row at the end of the page (out of sight below a long text), an entry of the text selection menu (hidden).

### The title in large text

`isTitleBelow` in `forms/actions/bar.ts` takes over the rule that `FormScreen` holds now, with a larger share for a page with "Clear". `FormScreen`, `StepBar` and the steps ask it. A page with `FormBody` hands it the title, as `FormScreen` does, and `TextPage` shows it above the text. The rule does not look at whether "Clear" is there at the moment, so the title never moves on Android. The numbers are measured on a phone.

### Conflicts

- `typed` and `sideOf` in `forms/conflict/choices.ts` already treat an empty text and an empty year as a version. Clearing on the other version makes the empty value the own one. If the other version is empty as well, the switch moves to it, and the own version keeps the last text that differed, so a press on it brings that back. New tests hold all three cases.
- `usePageField` shows "None" for an empty text while the field has a `version`, which it has only in a conflict. The same goes for `other`, so the row keeps its height. Android drops the `version` with reduced motion, because its fades are gone then. It tells the hook not to fade instead, so that "None" stays. "Required" still looks at the text itself.
- An optional `TextField` gets "None" as its placeholder in the same case. A required one, such as an area's name, does not, because it cannot be saved empty. SwiftUI shows it always, in the tone of a value and not of an example. Material shows a placeholder only in a field with the focus; without it the label stands large in the text's place, which is Material's look for an empty field. An optional field keeps the placeholder's slot from the start, empty without a conflict: a conflict arrives in a field that is already there, and a slot added later never shows.
- Tags and first ascensionists have no choice between versions. A save sends the list and what the form started with, and the device and the server apply the difference (`applyTags`, `applyClimbers`, `updateRouteRow`), so clearing removes what the person saw and keeps what someone else added meanwhile.

### What a screen reader hears

Both controls are named "Clear, <label>". The page of the first ascensionists is titled "First ascent", which has a year too, so there the label is "First ascensionists". After a press `sayCleared` in `ui/a11y/` announces "<label>, None", in the form in which `tellRefusal` names a refused field, and queued on iOS, because the button that had the focus is gone and the system speaks about its next one.

## State changes the reader sees

| Change                                       | How it moves                                                                                                                                     |
| -------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| The cross comes and goes                     | It fades in its place, with the times of `fields/fade/durations`. On Android it changes at once where an error icon stood                        |
| The text of a line goes                      | At once, as with the delete key. Android's label moves back as Material does it                                                                  |
| "Clear" comes and goes, iPhone               | With the page: the system's own glass motion. On an open page: at once, the title too, because the library sets the bar's buttons without motion |
| "Clear" comes and goes, Android              | It fades, and its room in the bar stays. Without that room the bar lays out again and the checkmark is gone for a frame. The title does not move |
| A long text goes                             | At once, and the placeholder stands there                                                                                                        |
| Tags are cleared                             | Every mark goes as it does with a tap on its row                                                                                                 |
| First ascensionists are cleared              | Only their marks go, as with a tap on a row. The rows stay until the search changes, and a name added just now is offered as new again           |
| Another version is chosen, one of them empty | The text and "None" fade over, as two texts do                                                                                                   |

With reduced motion the fades of the bar and the cross are left out or stay a plain fade, as the systems and Reanimated decide it now. Nothing slides on Android.

## Differences to the web

- The web has "Clear" only at its pickers, such as the grade. A text has none there.
- The web removes first ascensionists one by one, and tags with a tap each.

## Layouts

The bar and the fields are the ones of today in all four layouts. Tablet and foldable are checked on iOS only, because there is no Android tablet to check on. On the folded iPhone with two screens the system puts "Clear" beside the title and the other two buttons at the side.

## Tests

In Node: `useField` (clear tells the form, writes the native text, and does nothing while a version is on its way), `isTitleBelow`, `usePageField`'s text and room, and `choices` with an empty side. The bars and the pages are checked in the app and in recordings, as there is no component runner. Stories show the optional field filled and refused, and a description and a name whose chosen version is empty.

## Risks / Trade-offs

- [A press on "Clear" right after the last key, with a busy JS thread] → the handle empties the native view first, and `usePress` holds the press until the render. Checked with fast typing.
- [The iPhone's title moves as the first letter is typed] → shown to the maintainer. A place kept free would leave a hole in the bar.
- [#1867 moves files of the same forms] → it leaves `fields/text` and `fields/page` alone except for shared rows, so a rebase is small.
