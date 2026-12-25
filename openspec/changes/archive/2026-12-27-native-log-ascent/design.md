# Design

## Context

Everything the page is made of exists: the fields (`forms/fields/`), the page around them (`forms/FormScreen`,
`useLeaveGuard`, `useSubmit`), and the write (`ascents.create` in `sharedQueueable`). `temp/form/SampleForm` and
`temp/debug/useTestAscent` show the two halves, without the wait for
the server. The page for a long text and its row are #1540, which this change builds on.

## Guidelines

| Page                                                                                              | What it says                                                                           | Here                                                                                                                                                                     |
| ------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| [HIG, Modality](https://developer.apple.com/design/human-interface-guidelines/modality)           | Name the task, a clear way out, ask before typed content is lost                       | As it says: title, Cancel, the app's leave question                                                                                                                      |
| [HIG, Entering data](https://developer.apple.com/design/human-interface-guidelines/entering-data) | Prefill, offer choices, Save only once the required data is there                      | As it says: today is filled in, only the notes are typed                                                                                                                 |
| [Material 3, Dialogs](https://m3.material.io/components/dialogs/guidelines)                       | A full-screen dialog for a form, "Save", never disabled, long headlines in the content | As it says on a phone. On a tablet Material wants a dialog in the middle: every form of the app is a full page with fields of a limited width, and this one follows them |
| [Material 3, Text fields](https://m3.material.io/components/text-fields/guidelines)               | Notes grow with their text, at most three joined fields                                | Notes have a page of their own instead                                                                                                                                   |

## Decisions

A route has two ids in the device's database: `nid`, the server's number, negative until the row is uploaded, and `id`, the
uuid the device made, which stays the same. Shared code calls them the serial and the device id.

### The page

`src/ascents/form/`, a new folder:

- `AscentScreen`: reads the route and shows the form, or why there is none. the route files under
  `app/(modals)/routes/[id]/ascents/add/` only export the pages.
- `AscentSteps`: the folder's layout. It holds the values and the save, for all pages, and leaving the
  form with changes asks. The leave question, the wait and the toasts are `forms/actions/useQueuedSave.ts`, for every form
  that saves through the queue. `AscentContext` hands all of it to the pages.
- `AscentForm`: the first page, `FormScreen` with the bar and the fields.
- `AscentNotes`: the second page, a `TextPage` (#1540). Its title stands in the bar, because the text is all the page has.
  It keeps the text until Done (a checkmark on iOS) hands it to the form. Any other way out asks if the text changed. iOS
  leaves by an X and Android by the back arrow: Apple's and Google's calendars do so on the pages of a new event that set
  something up, and drop the input there. They do not ask, but there a few taps are lost, here maybe a long text.
  A link to it opens the first page instead (`+native-intent.ts`): alone it would have no form to go back to.
- `AscentFields`: the fields alone, with values, grades and scale as props. It has the story. The others draw with Expo
  Router's stack, which Storybook lacks, so they join `ROUTE_ONLY` in `stories.test.ts` and are checked in the app.
- `ascentRoute.ts` and `useAscentRoute.ts`: the read from the device, and when it runs.
- `logAscent.ts`: the arguments of the write.

Fields in the web's order, in three groups: type, grade and rating; date; notes. The notes are a row that opens their
page: typing needs the whole screen, most ascents are logged without notes, and the Markdown editor (#1544) can take the
page's place later. Log stays on the first page, so an ascent never needs the second. Labels are the web's
`ascents_form_*` keys, the grade has its hint `ascents_form_gradeHint`, the notes the placeholder `editor_placeholder`, the
title is `routes_logAscent`. The action is `routes_log` ("Log"), which `interface/native-forms` names for this form.

The route stands in the form body's `subtitle`, which `FormScreen` starts to pass on: "Karma · 7A", or only the name
without a grade. The web has a card with a coloured grade that links to the route page. There is no native route page yet,
and the subtitle is what the form already has.

### Reading the route

`id`, name and grade of the route that `rowWhere` of the shared queue finds, by number or uuid. Read when the page opens and
again after each sync of the stream until it is found, not watched: a watch can be late when its stream reports synced.

It needs no check of its own for the right to log. The `guidebook` stream sends a route only to members whose role has
`region.read`, and that is all that `canLogAscent` asks. A stranger's route is therefore "not found". The server checks
again.

A route that is not there is "not found" only once the `guidebook` stream has synced. Until then the page shows the title,
and after half a second `common_syncing` under it, with no fields. The route that the form opened with stays
until it closes, so a deletion elsewhere does not take the typed notes away.

"Not found" is the app's `ContentNotice` with `routes_notFound` and `error_gone_body`, and a bar with only the way out. For
that the `action` of `FormBar` becomes optional.

### Writing

`sync/offline-writes` ("A form waits briefly for the server when online") decides how a form saves, and no native form does
it yet. `forms/actions/saveQueued.ts` does it for every one to come: `enqueue`, then, unless an attempt to connect has failed,
`answerOf` for up to 10 seconds and `settleShown`, all from the shared queue. It answers with a refusal for the form, worded
by `reason` of `sync/refusal.ts`, or with whether the write is still waiting. `useSubmit` takes one press at a time, and
`FormScreen` shows a refusal at its field or in the app's dialog.

The write is stored before the wait, so there is nothing left to discard: while the form waits, leaving it asks nothing and
the ascent stays saved (`useLeaveGuard` counts the form as unchanged while it saves). `saveQueued` asks its caller whether
the form is still open before it settles a refusal. Once the form is gone, the refusal is left for `RefusalNotices`, as for
any write whose form has finished.

`logAscent` leaves out what is empty and sends the rest as the strings the schema takes. The route always goes by its uuid,
which finds the row before and after its upload, on the device and on the server. A route that has left the device is
refused with `routes_notFound` before anything is queued. The form makes the ascent's `uuid` once, when it opens:
`ascentQueue` replaces a waiting row with the same id, and the server answers a second create with the first.

After the save the form closes. A toast says `form_savedOnDevice` when the write still waits, as on the web, and
`common_saved` otherwise.

### The sample form

`temp/form/SampleForm`, `SampleFields` and `app/(modals)/sample.tsx` go, with their link in the feed. Every field they show
has its story. `SampleSteps` goes with its
pages under `app/(modals)/steps/`: this form has two pages itself.

### Grades and scale

`useGrading()` beside `useGradeScale` gives a choice of grades what it needs: the grades in the shape the shared helpers
take, and the reader's scale. `useFilterOptions` uses it too. The title's grade comes from `useGradeOf`.

### Dates

`localIsoDay(new Date())`, read when the form opens, is both the default and the latest day.

## State changes the reader sees

| Change                                                               | How it moves                                                                                   |
| -------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------- |
| The page comes and goes                                              | The system's own modal, as for every form                                                      |
| "Loading…" appears, the fields replace it                            | No motion: a read from the device takes milliseconds, and it only shows when that takes longer |
| Type, grade, rating and date change                                  | The fields' own motion (#1536), unchanged                                                      |
| The notes page comes and goes                                        | The system's own push within the modal                                                         |
| The row shows the confirmed notes                                    | No motion of its own: the text is there when the page slides away                              |
| Log becomes active (iPhone)                                          | The system's button fades                                                                      |
| Log turns into the busy sign, for up to 10 seconds with a connection | As in every form                                                                               |
| A refusal appears                                                    | At the field or in the app's dialog, as in every form                                          |
| The toast                                                            | The app's toast, with its own motion                                                           |

With reduced motion each of these follows the system or the component it comes from. The page adds no motion. The page
change itself still slides on Android with animations off, as every page change of the app does.

## Layouts

`FormBody` limits the width and keeps clear of the system's edges, so the page has no layout of its own for a tablet or
landscape.

## Differences to the web, on purpose

- No breadcrumb and no card for the route, but its name and grade under the title.
- The date is one field with the system's picker, without the Today and Yesterday buttons.
- The notes have no hint, because the web's names mentions, which come with #1544.
- An ascent saved online says "Saved", because the form does not open the route page, where the web shows it.
- No conditions, earlier notes or media: see the non-goals.
- The form closes onto the page it came from. The route page does not exist yet.

## Tests

`useAscentRoute`'s query, `logAscent` and `saveQueued` run against `deviceDatabase()` in Node, as `save.test.ts` does. A story
shows the fields. The bar, the leave question and the states of the page are checked in the app on both systems.
