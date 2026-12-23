# Proposal

## Why

The native app has no form yet. Every add, edit, log and settings form of the plan (`add-native-app`, design
decision 15, `interface/native-forms`, `navigation/back-navigation`) needs the same frame: a modal with each
platform's Cancel and Save, steps inside one modal, and a question before typed input is lost. #1269 builds that
frame once, before the first real form.

## What Changes

- A `(modals)` route group, a stack that the root layout presents as one modal: a page sheet on iOS, a full-screen
  page from the bottom on Android. A form is a page in it; a form with steps is a folder with a stack of its own.
- `FormScreen`: the platform's top bar over a column of fields. iOS: Cancel and a prominent action. Android: a close
  cross and a text action. A later step keeps the system's back button in place of Cancel.
- `useLeaveGuard`: while the form is dirty, Cancel, the sheet's swipe and Android's back ask first. Finishing after
  a save does not, and can go on to a new page. A form opened by a link from a closed app leaves to the start page.
- `src/forms/fields/`: the text field in each system's own look and `FieldGroup`, beyond what #1269 asked for. Other
  input types follow in #1499.
- One new message, `form_discard`, for the button that answers `form_leaveConfirm`.
- A temporary sample form and a sample form with steps, opened from the temporary Feed page.

Nothing here is client-breaking: no route, server call or synced table changes.

## Differences from the web's `Form.svelte`

On purpose:

- The web labels Save with an icon on a phone and shows Cancel as an arrow. Here both follow the platform (plan).
- The web asks only in the parking wizard and the topo editor. Here every form with input asks (plan).
- The web shows a numbered step indicator. Here each step is a page with its own title and the system's back button.
- The web's browser question offers OK and Cancel. Here the button names what it does.

Not built here, because the first real form brings it with the shared form logic: waiting for rows (`waitFor`), seeding
and fingerprints, the offline state over a form, and the
"saved on this device" note.

## Non-goals

- The theme (#1265), the language runtime (#1300, #1301), the toast and the confirm dialog (#1270).
- Tablet windows (#1266).
