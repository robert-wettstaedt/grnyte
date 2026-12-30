# Design

Native paths are under `apps/native/src/`.

## Context

`useEditForm` (`forms/edit/`) holds an edit form for all its pages. It gets the values the form opened with, as `seed` or in
`refused.form`, and the row as the device holds it now (`live`, a watched query), and lays the person's `changes` over the
opened values. A save sends the values and `was`: the changed fields with the `seed` value they replace. The server refuses
a field whose stored value is neither its `was` nor the new one, and of a list applies only what was added and removed
between `was` and the new list.

`useConflicts` holds a `Choice` for each refused field. It takes the other version from `stored`, which is `live` unless the
row is `pending`: such a row still shows this device's own refused value. For a field with a choice `seedPast` moves the seed
to the version that is shown. Every other field keeps its first seed and value for as long as the form is open. That is the
fault.

All reads are of synced streams on the device, and all writes stay the mutators they are. No schema change.

## Goals / Non-Goals

**Goals:** one rule for what an open form shows after a conflict, with seed and values moving together, in all four forms.

**Non-Goals:** as in the proposal.

## Guidelines

No new control, page or text. Effort medium, deviation none. No library or system part decides which data a form shows; the
fades and rolls that exist are used.

| What changes                                            | How it moves                                                                                                                                                                                                                                                      |
| ------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Name, first ascent year (text fields)                   | the text fades out and in (150 ms, 200 ms), as for a chosen version                                                                                                                                                                                               |
| Description, notes, tags, first ascensionists (rows)    | the same fade; the row grows or shrinks with `FieldGroup`'s `moves`. Route and ascent switch that on for any conflict, area and block only for one in name or description: they get it for any. On an iPhone the system's list gives a row its new height at once |
| Grade, rating, ascent type, date, temperature, humidity | as each does for a chosen version today                                                                                                                                                                                                                           |
| A block's location                                      | the rows slide and the map is drawn anew, as when it is set or removed in the form                                                                                                                                                                                |
| A field whose value stays                               | not at all                                                                                                                                                                                                                                                        |

With reduced motion each field does what it does today for a chosen version: nothing travels.

## Decisions

### 1. The rule is a pure function in the shared package

`packages/shared/src/forms/takeOver.ts` (new) answers a form's new `seed` and `values` from the old ones, the row as it is
stored now, the fields that stay, and the form's lists. For each field:

- With a choice, being entered (decision 3), or `undefined` in the row (not known on the device yet): both stay.
- A list: the seed becomes the row's list, the value `restoreList` of the row's list with one write, from the old seed to the
  old value.
- Not changed (`differs` of `forms/was.ts` says so): the seed becomes the row's value, and so does the value if the two differ. A
  space typed at the end is no difference, and stays.
- Changed: both stay. If the row has yet another value, the old seed makes the server refuse the field and offer a choice,
  instead of overwriting it.

Applied twice with the same row it changes nothing more. The type `Lists` moves there from `forms/refused/restored.ts`.

It is not `restored`: that lays queued writes, which name their fields, on a row and makes new choices. Here the form is open,
and its choices exist.

### 2. The form applies it on every newer copy, from the first conflict on

`useEditForm` applies the rule during render, as `useConflicts` already takes `theirs`, whenever the form has a choice and
`stored` is there. No moment of arrival is looked for: the row from before the save is equal to the seed, so the rule changes
nothing until the newer copy comes. PowerSync applies a checkpoint in one transaction, so a route and its lists arrive
together. A later change by others while the form still has its conflict is taken over too, which follows from the same rule
and is wanted: what is shown stays true.

It waits 0.8 seconds after a choice comes in (`useRested`, new). While its list slides apart for the choice, iOS does not give a row
the height of a new text: a description of three lines was cut to one and then jumped. A save in between is no problem, as the
server only applies what the person changed.

The step from one state to the next is a pure function in `taken.ts` (new), so that it can be tested. It answers nothing when no
field moves. It also moves the values the form opened with, by the same rule: a form with a refused edit compares with them
to decide whether leaving asks. Lists are compared as sets, so an order alone moves nothing. The row arrives after the first render, so
the taken state is `undefined` until something was taken over, as `useConflicts` does it with `own ?? opened`.

It does not wait for a save that runs. What the save sends and what its refusal is read against are the values of the moment it
was pressed. A changed field stays as it is meanwhile, and a list only gains or loses what others changed.

`forms/edit/` holds seven modules, the limit. `useEditForm.ts` moves with the two new ones into `forms/edit/state/`.

### 3. A field that is being entered stays out

A page of the form holds a draft that started from the form's value and hands it over on Done. If the seed moved under it, Done
would hand over a list without the other person's tag, and the save would remove that tag. A typed description would replace the
other person's without a word. Android's calendar holds a day until OK, and a position asked for arrives seconds later: the same. A text that has the
focus must not change under the fingers, also when what is typed happens to read as the old value again.

So whatever enters a field says so, by the field's name, and the rule leaves both its seed and its value alone. The other fields go
on: a name that is tapped again right after the refusal must not hold back the description. `forms/edit/state/entering.ts` (new) has
`EnteringContext`, given by the three layouts that call `useEditForm`, and `useEntering(name, on)`, a layout effect that reports and takes back.
Without a form that gives it, as when something new is logged, it does nothing. `useHold` is taken by `accessory/held.ts`. It is called by

- the pages, for as long as they are mounted: `TextStep`, `RouteTags`, `RouteFirstAscensionists`, `LocationStep`,
- `useSheet` and Android's `RequiredDate`, while they are open,
- `useCurrentSpot`, from the press until the position is there or the wait was stopped, the question for access included.

A text's focus is told apart from these, as one name for the form. `useField` sets it in `onFocusChange`, before that returns early, and
clears it when the field is left or goes, but only while the name is still its own: the next field can report first. iOS does not always
report that a row scrolled away lost its focus (`useCheck.ts` says so), so there a closed keyboard clears it too, whatever closed it.

Once it ends, the value is in the form in the same commit, and the rule treats it as changed or not. The names are those of the
values already, because a refusal finds its field by them. Merging into each draft instead would need the rule in every page.

One report comes later than its sheet: a number that had the focus tells its text while the sheet closes. `useNumber` then reports only
while the form still holds the number it last told. If another one stands there, it was taken over meanwhile and stays. A last key that iOS
left out is told as before.

### 4. A field shows a new version without having two

A text field only takes a value from outside with a new `version`, and else goes on showing the old text while the form holds the new one.
So a value that is taken over needs a new `version`. Today a `version` also means "in conflict": an empty
field then reads "None". The two come apart: `conflicting`, which the sheet fields already have, says the latter for
`TextField`, `PageField` and `PlainNumber` too, and `version` only says when to fade.

`useEditForm` answers `versions`, one for each field: `<taken>-<picks>`, how often it was taken over and how often a side of
its choice was picked. It is there from the start, because a version that appears does not fade. `FieldConflict` loses its own
`version`, and `TagsField` and `FirstAscensionistsField` pass one on to their `PageField`.

## Risks / Trade-offs

- `useEditForm` serves four forms. What decides is in two pure functions with tests; the hook gets a test of its own for the
  waiting.
- A new way to enter a value of a form that is not told by one of the callers above has to call `useEntering`. `AGENTS.md` says so.
- iOS says nothing when the small calendar of a date or a menu is open. Both hand over a picked value at once and hold no draft. A date taken over while it is open shows in the row and the calendar, and a day
  picked after that replaces what is shown.
