# Design

Native paths are under `apps/native/src/`.

## Context

`readEditedAscent` and `saveAscent` (#1799) read and save an edited ascent. `useEditForm` holds an edit form's changes, its
conflicts and its save; `useEditable` answers the row and whether there is a form; `EditNotice` stands where there is none. The
form that logs an ascent (`ascents/form/`) has the fields and the notes page. The route's form (`route/form/`) shows how an
edit form is put together from these.

`was` is what an edit sends beside its values: for each changed field the value that the form opened with. The server writes
a field only while it still holds that value, and otherwise answers with a conflict that names the field.

Two forms of an ascent differ only in where their values come from and how they save. So the page is one, and each form
brings a provider.

## Goals / Non-Goals

**Goals:** one page for logging and editing, one shape for its values, no second copy of a rule.

**Non-Goals:** opening the form with a refused write. `useEditForm` takes one as `refused`; #1803 passes it.

## Guidelines

No new control and no new kind of page. The form is a modal with Cancel and Save in its bar, as every form of the app, whose
plans name the pages of the Human Interface Guidelines and of Material that say so. Effort small, deviation none.

## Decisions

### One page, two providers

| Module                             | Change                                                                                                                       |
| ---------------------------------- | ---------------------------------------------------------------------------------------------------------------------------- |
| `ascents/form/AscentContext.ts`    | Holds what the page needs of either form: values, conflicts, save, route, `state`, title, action, the address of the notes   |
| `ascents/form/AscentSteps.tsx`     | Still the provider of a new ascent                                                                                           |
| `ascents/form/AscentEditSteps.tsx` | New: the provider of an edited one, with `useEditable` and `useEditForm`, as `RouteSteps`                                    |
| `ascents/form/AscentScreen.tsx`    | Takes in `AscentForm.tsx`, which goes. Without a form it shows `EditNotice`, which has the two notices it drew itself so far |
| `ascents/form/AscentFields.tsx`    | Takes `conflicts`                                                                                                            |
| `ascents/form/AscentNotes.tsx`     | Unchanged                                                                                                                    |

The routes `app/(modals)/ascents/[id]/edit/{_layout,index,notes}.tsx` only export them.

### One shape of values

The form for a new ascent has `date` and `undefined` for nothing, the edited one `dateTime` and `null` (`AscentEdit`), because a
conflict goes by the server's names. `AscentValues` becomes `AscentEdit` with the type optional. `logAscent` and
`refusedAscent` follow, and `refusedAscent` then reads a refused new ascent and a refused edit with one function. The args that
`logAscent` queues stay the same, so a write that waits on a device since the last build is not affected.

### Reading

- `readEditedAscent` also answers the ascent's route as `AscentRoute`, for the card above the fields. `ascents` and `routes` come
  in streams of one priority (2), which PowerSync applies in one transaction, so an ascent is never there before its route. One
  whose route is missing all the same shows its form without the card, because the save needs only the route's number.
- `useEditable` waits for the stream `region_activity`, which brings the ascents.
- For the conflicts the ascent's row is watched with the statement that `ascentRow` runs.
- `canEditAscent` asks who the reader is. `useEditable` hands their id to `canEdit` as a third argument, which the other forms ignore.

### Opening

"Edit" goes to `/ascents/<uuid>/edit` with `router.navigate`, so two quick taps open one form. The uuid is the row's id on the device
and stays the same when the ascent uploads, while the number of a waiting ascent is a stand-in. `rowWhere` finds both, so an
address with the number works too.

### The line and the card

`FormBody` shows as `subtitle` either a text or a card with React Native content. An edited ascent needs both once there is a
conflict. The card becomes a property of its own, `about`, in `Body` and `FormScreen`; `subtitle` is then a text only. The line stands above the
card, as on the web. On Android the card slides down when the line arrives (`useLayoutMotion`), as the fields do. On iOS the form's own animation, keyed by the line, covers it.

### Fields with a conflict

A field with a conflict stands alone with its `ConflictField`. Type, grade and rating are one card of three; as soon as one of
them has a conflict each gets its own. `FieldPair` of the route's form does this for two fields. It becomes `FieldCards` in
`forms/fields/group/` with a list of fields, and both forms use it.

### The latest day

The date field takes no day after today. An ascent logged in a time zone further ahead can be dated tomorrow, and then the
day that the field shows is the limit, so that the picker never starts outside its range. That holds for the other version of a conflict too.

### Deleted elsewhere while the form is open

The form stays, and the save says that the ascent was not found. That is what the forms of routes, areas and blocks do. Closing the form
would take away what the person is typing.

### No permission

`EditNotice` takes the text for `denied`. The ascent's is `ascents_notYours`, as on the web; the general one speaks of edit access,
which does not help here.

### Notes for later builds

The comment on the `ascents` mutators names `update` too. The columns are named in `schema.ts` already.

## State changes the reader sees

| Change                                  | How it moves                                                                                                       |
| --------------------------------------- | ------------------------------------------------------------------------------------------------------------------ |
| The form comes and goes                 | The system's own modal                                                                                             |
| The notes page comes and goes           | The system's push within the modal                                                                                 |
| "Loading…", then the fields             | No motion: a read from the device takes milliseconds                                                               |
| A type is chosen                        | The tile's own motion                                                                                              |
| Grade up and down, stars filled         | The fields' own motion                                                                                             |
| The date changes                        | No motion: the system's picker writes it                                                                           |
| The notes' row shows what was confirmed | No motion: it is there when the page slides away                                                                   |
| A conflict arrives                      | The line fades in, the card and the groups slide to their new place, the choice fades in. A toast says so too      |
| A version is chosen                     | The tile, the grade and the stars move as above, the start of the notes fades over, the date changes at once       |
| Save turns into the busy sign, a toast  | As in every form                                                                                                   |
| The row behind shows the new values     | It has them when the form has slid away. A new date can move the row, which slides as the list does for any change |

With reduced motion each follows the system or the component it comes from. The page adds no motion of its own but the card's.

## Layouts

`FormBody` limits the width and keeps clear of the system's edges. Five short fields need no second column, so tablet and
landscape keep one.

## Differences to the web, on purpose

- No temperature, humidity, photos, videos or earlier notes: see the non-goals. No path of areas above the fields.
- The card with the route does not lead to it, as in the form for a new ascent.
- A save closes the form onto the page it came from, and one without a change writes nothing.

## Options checked

Everything is an existing part: Expo Router's modal group and nested stack, and the fields on `@expo/ui`. Nothing is drawn by hand and no
package is added.

## Risks / Trade-offs

- [`FormBody` and `FieldPair` serve other forms] → their stories, the route's form and the form for a new ascent are opened again.
- [A type that a later version adds] → it is read as a try, and only a change of the type itself would be refused. It cannot happen
  with today's four types.

## Tests

The read and the save run in Node against `deviceDatabase()`; the link tests cover the address. Stories show the fields filled,
empty and with conflicts, and a form with line and card. The page and the way to it are checked in the app.

Seams, each test written first and seen red: `readEditedAscent`'s route, `logAscent` and `refusedAscent` with the shared values, and
the address through the router.

## What goes

`AscentForm.tsx`, the notices in `AscentScreen`, `route/form/FieldPair.tsx`, the second reading of refused args in
`refusedAscent.ts`, and `ascent-edit` in `ui/gaps.ts`.
