# Design

Native paths are under `apps/native/src/`.

## Context

`RefusalNotices` (`ui/refusals/refusals.tsx`) reads the kept refusals with `readRefusals` and draws a `RefusalCard` for each. It is
away while a form is open (`isForm`). Each refusal has an `href`, the address of its form, while its subject is on the device. For
ascents these are `/routes/<id>/ascents/add` and `/ascents/<id>/edit`, which are the native pages too.

`forms/refused/` and `ascents/form/device/refusedAscent.ts` turn a refusal into what a form starts with, and `saveAgain` saves it and
settles the notice (#1802). `useEditForm` takes a refused edit as `refused`. No screen uses any of it yet.

Both ascent forms are a provider around one page: `AscentSteps` for a new ascent, `AscentEditSteps` for an edit. A form about a row
reads it once through `useFormRow`, which keeps what it found first.

Refusals live in `write_outcomes`, a table of the device only. `ascents` and `routes` are synced streams, read from the device; nothing is read from the server. The saves are the queued mutators
`ascents.create` and `ascents.update`.

A root refusal is one that shows a notice; writes refused with it stand under it. For a refused create, `dependents` counts them.

## Goals / Non-Goals

**Goals:** Open for ascents out of the parts that exist, in a shape that #1475 can extend with one name per kind of write.

**Non-Goals:** anything in the web app or the shared package.

## Guidelines

No new control and no new page. The card's buttons are those of the toast, the form is the modal that is there. Effort small, deviation
none. The Human Interface Guidelines (Alerts, Buttons) and Material (Dialogs) both put the button people most likely want at the trailing end of a row,
so the order is Share, Discard, Open.

## Decisions

### Which notices offer Open

`ui/refusals/openHref.ts` answers the address with `?restore=<refusal id>` as in the web app, or nothing: when the refusal has no `href`, or when
its write is not one of `ascents.create` and `ascents.update`. The other kinds have an `href` too, but their native forms do not take a refusal
yet, and would open without the values. `RefusalCard` takes `onOpen`, and shows the button when it is given. It opens with
`router.navigate`, so two quick taps open one form.

Share follows the web app's Copy: it shows when there is no Open, and beside Open on a refused create, because what waited behind it can hold words that the form does not show.

### The refusal is read together with the row

The fields must not show before the row and the refusal are both read. Instead of a second hook and a second waiting state, the read that
`useFormRow` runs answers both at once:

- `readNewAscent(restore)`: the route, and the refused ascent with that id if there is one.
- `readAscentEdit(restore)`: the ascent, and the refused edit: the one with that id, else the first that is kept for this ascent. So "Edit" on the
  row needs no change. As before, it waits online for the server's copy after an upload (`awaitsServer`).

Both live in `ascents/form/device/opened.ts`. They return the read function, which `useFormRow` needs to stay the same from render to render: the
steps make it once, in state, with the `restore` that the page opened with. In a layout `useLocalSearchParams` also holds the parameters of the page inside it, so
`restore` is there on the first render and gone on the notes page, which is why it is read once.

An unknown `restore` opens the form as without it, as on the web.

`keptRefusal` stays for the create. `keptEdit(db, name, row, id)` beside it finds an edit by the number or uuid in the write itself, not by its subject, which is missing once the ascent's route is off the device.

### A discarded edit is not opened

"Discard my edit" hides the notice at once, but the refusal stays stored until the toast with Undo closes, which has no time limit. The list of hidden ids is state of `RefusalNotices`
today. It moves to `forms/refused/discarded.ts`, a store outside React as `toaster` is, so that `keptEdit` leaves those out: "Edit" then opens the ascent as it is on the device. Undo brings the notice back
as today. The store is emptied when `RefusalNotices` unmounts, as the state is today.

### Values

`AscentSteps` holds the changes on top of what it opened with, as `useEditForm` does, because the refusal arrives after the first render. It
saves under the refused ascent's uuid. `saveAgain` takes a missing refusal and then only saves, so that neither form has to choose.

### Why it was refused

`reasonOf(refusal, fields)` in `forms/refused/reason.ts` answers one of three:

| Refusal                                           | Shown                                                                                          |
| ------------------------------------------------- | ---------------------------------------------------------------------------------------------- |
| with conflicts                                    | nothing of its own: the line and the choices of `useConflicts` say it                          |
| names a field of the form                         | `refusal` for `FormScreen`, marked as `known`: the field shows it, and an iPhone scrolls to it |
| any other, also of a field the form does not have | the line above the fields (`subtitle`)                                                         |

A dialog is what `FormScreen` does for a refusal without a field. For a form that is just opening it would say again what the notice said a moment ago, over the
values the person wants to see, and be gone after OK. The line stays.

The line stays as long as the form is open: it says why the ascent was refused before, and a line that left with the save would let Android's fields jump. A new
refusal of the open form shows as in any form, and the line of `useConflicts` takes the place of the reason when a save comes back with conflicts.

`useReopened(save, at)` in `forms/refused/` gives the field's reason until the first save, and after it what the save itself answers. It hands on the object that
the read made, because `useFormCheck` takes every new object for a new refusal.

`known` is a new optional property of `Refusal` (`auth/api.ts`): the person has read this one before, on its notice. For it `useFormCheck` gives no failure vibration. `useCheck` tells
`tellRefusal` that the note is a known one, as long as nothing was asked of the form yet: Android then reads it out as the iPhone does, instead of opening a dialog over the
form a second after it opened, because the type, the grade, the rating and the notes take no focus. On the iPhone nothing changes: VoiceOver reads out the field. An empty required
field that a later press finds is told as always.

### Leaving

`useEditForm` counts a restored edit as changed, because its values differ from the row. The question before leaving would then come without anything having been typed,
although the refusal is kept. So with `refused` the question depends on the difference from the restored values; without it nothing
changes. What the save sends stays the difference from the row.

### The notice moves out

Today the list is unmounted the moment a form's address is in front. With Open the person has just touched it, so it slides out below the
form that comes up, with `usePresence` and `Slide`, which toasts use. Under the share sheet and the keyboard it still goes at once: iOS draws the share sheet
below it, and the keyboard would push it up first.

## State changes the reader sees

| Change                                        | How it moves                                                                               |
| --------------------------------------------- | ------------------------------------------------------------------------------------------ |
| A press on Open                               | The button's own press look; the notice slides out below while the system's modal comes up |
| The form is left without saving               | The modal goes, the notice slides in as it does today                                      |
| The form is saved                             | The modal goes and the toast comes. No notice: it is settled before the form closes        |
| One of several notices is settled             | The others are back with the slide of the whole list                                       |
| "Loading…", then the fields with their values | No motion: a read from the device takes milliseconds                                       |
| The line with the reason                      | No motion: it is there when the form opens and stays                                       |
| The mark at a refused field                   | None: it is there when the form opens. It goes when the value changes, as after a save     |
| A version is chosen                           | As in every edit form                                                                      |

With reduced motion `Slide` and the modal follow the system.

## Layouts

The form keeps its one column on tablets and in landscape. The card is at most 512 wide and its buttons wrap.

## Differences to the web, on purpose

- Share in place of Copy, until a build has the clipboard (#1475).
- Open is the last button, not the first.
- A reason without a field stands in the line above the fields; the web shows it as an error of the form.
- No review line on the ascent's row.

## Options checked

Expo Router's own parameters, modal and `navigate`; the form parts and `Slide` of the app. Nothing is drawn by hand and no package is added.

## Risks / Trade-offs

- [`useEditForm` serves every edit form] → only the branch with `refused` changes, which no other form passes.
- [`RefusalNotices` reads the list again after `saveAgain` settled it, a moment later] → if the old notice shows for an instant when the form closes, a recording
  would show it; it is checked on both systems.
- [The person may no longer edit the ascent, such as an admin who lost that role] → Open leads to the page that says so, as on the web, and the words of an edit are then not
  offered. Reading the permission for the card is not worth it for this case.
- [Open over a place's sheet on the iPhone] → the way that a link to a form takes, which is specified; it is checked in 4.2.
- [Two roots for one ascent] → Open names its own; "Edit" takes the oldest, as on the web.

## Tests

The reads, the reason and the address run in Node, the reads against `deviceDatabase()`. The card has stories. The way through the app is checked on devices.

## What goes

The `shortcut:` comment in `RefusalCard` names Open; it keeps only the Copy button. The state that `AscentSteps` copies its first values into.
