# Design

## Context

See `proposal.md` for the reason. What shapes the approach:

- `src/app/_layout.tsx` shows `SignedOut` instead of a navigator while nobody is signed in. `SignedOut` holds one state
  object and swaps pages, so there is no history for the system to go back through.
- Expo Router has no public way to nest a navigator that is not made of routes. System navigation needs route files.
- `src/forms/FormScreen.tsx` holds the check logic of a form (which field fails, who takes the focus, the dialog) and
  draws a bar with a close button. The signed-out pages need the first and not the second.
- `showRefusal` asks `ConfirmHost` to draw its dialog, and only the signed-in layout mounts one.

No data is read or written differently: the pages call the same functions of `src/auth/flows.ts`. No live query, no
`run()`, no schema change, no migration.

## Goals / Non-Goals

**Goals:** one stack with real pages; one text field for the whole app; one source for the username and password rules.

**Non-Goals:** a general "public pages" area; a password strength meter; a reusable grade scale setting for the
settings page (#1435 covers the control itself, and the settings page can take it from `src/forms/fields/` later).

## Decisions

### 1. The pages are routes in `src/app/signed-out/`

`_layout`, `index` (welcome), `sign-in`, `create-account`, `forgot`, `code`, `new-password`. Each file only connects a
screen from `src/auth/screens/` to the flow.

A real folder, not a pathless group: a group's `index` would compete with `src/app/index.tsx` for `/`. Not named
`auth`, because `rocks.grnyte:/auth` is the return address of the coming provider sign-in.

Alternative: keep one route and draw a stack by hand with `react-native-screens`. Rejected: it would rebuild what the
router does and miss its header.

### 2. Two root stacks, each guarding the other's routes

While signed out the root layout renders a stack whose signed-in routes all sit under
`<Stack.Protected guard={false} redirectTo="signed-out">`. `AppStack` protects `signed-out` the same way but without
`redirectTo`: the router then ignores a link to it, and the page being read stays. A guard that turns false also
removes the screen's history.

Inside `signed-out`, `code` and `new-password` are guarded by the flow's state. No link opens a
signed-out page: `src/app/+native-intent.ts` drops it in the running app and starts a closed one at `/`. Opened from a
link, such a page would have no welcome page below it.

An unlisted route is open, so a Node test derives the root's route names from `src/app` and fails when one is missing
from the signed-out stack's list. A folder with a `_layout` is one route, any other file is a route of its own
(`media/[id]`, `media/index`, `index`). The router adds `_sitemap` and a not-found page by itself, and both would open
while signed out, so the app has its own `src/app/_sitemap.tsx` and `src/app/+not-found.tsx`, which the guard covers.

After a sign-in the stack lands on the first unguarded route by file order, which is `index`. `Redirect` never runs
there, because it waits for a focus that does not come, so `index` replaces itself in a plain effect.

Alternative: one stack for both. Rejected: `SignedIn` opens the account's database around `AppStack`, and it must
unmount on sign-out.

Swapping the two stacks at the root is the one part that reading the documentation could not settle. Task 1.1 proved
it on the simulator; its result stands under the task.

### 3. The flow's state stays in memory, in the folder's layout

`signed-out/_layout.tsx` keeps what `SignedOut` keeps today (the code step, the session of a confirmed code, when the
code was mailed, the address, whether a call is running) and gives it to the pages through a context. Nothing of it
goes into route parameters, which end up in the navigation state and in links.

What the root layout passes in today (`flows`, `endedByItself`, `onSignedIn`, `locale`) reaches the
folder's layout through a second context, since a route takes no props.

Each page keys its screen by `locale`, as today. The layout and the stack are never keyed, or a language change would
lose the code step and the history.

The system's back runs no code of the flow, so each guarded page clears its part of the state when its route is
removed: `code` the code step, `new-password` the confirmed session, `forgot` the note about a contested sign-up. The
address stays, for the page that asked. Without this a confirmed reset would stay open for a later link. A
reset page that is already in the stack is kept when a contested sign-up leads back to it, or its removal would clear
the note just set.

### 4. One pure function decides the pages after a step

`src/auth/signedOut/next.ts` takes the page and the step the server answered and returns the pages the stack should hold:

| Step                            | Stack afterwards                 |
| ------------------------------- | -------------------------------- |
| Code mailed                     | the current pages, then the code |
| Code confirmed, password needed | welcome, sign in, new password   |
| Contested sign-up               | welcome, sign in, reset password |
| Signed in                       | none: the root layout switches   |

So back never reaches a used code. Switching between sign in and create account replaces the page. The function has a
Node test, which takes over from the `Walkthrough` story.

`usePreventRemove` holds the page while a call that leads to a next step runs, a reset request included, and the buttons
check the same flag. A late answer could otherwise open the code over another page.

A step sets the state and navigates in the same handler: the router queues the navigation and runs it once the guard's
new value has rendered (tried in task 1.1). Opening the reset page from sign in clears the held state, so a contested
note from an earlier sign-up does not show there.

### 5. Pages are built on `FormBody`

The check logic of `FormScreen` moves into a hook, `src/forms/useFormCheck.ts`, that `FormScreen` and `AuthPage` both
use. `AuthPage` is then `FormBody` with a line of text under the title, the fields, the action and the links.
`FormBody` gains an optional `subtitle`. On Android it reads the header's height from the context with 0 as the
default, because the profile step stands outside any navigator.

The action is a wide filled button, not a word in the bar: the page is not a modal and its bar already holds back. It
is pinned to the bottom of the page and rides on top of the keyboard, so it stands at the same place on every page and
under the thumb. `FormBody` takes it as `pinned`: a React Native view below the form, because SwiftUI's
safe-area inset is not among Expo UI's modifiers. iOS lifts it with a `KeyboardAvoidingView`; Android pads the page by the
keyboard's height itself, because that view misses a keyboard that stays open from one page to the next. Where the height is short, a phone on its side
(under 500 points) or text larger than one and a half times the default, `src/auth/ui/pinned.ts` lets it scroll below
the fields instead, as a `FormButton` in the form. The links stay below the fields, and the terms line is the form's
`footer`. The bar's title stays empty because the title stands above the fields, as on every form.

The welcome page scrolls where its lines do not fit.

Email and password stand in one `FieldGroup`. Material's own sign-in picture joins them the same way.

The signed-out layout mounts a `ConfirmHost`, or no dialog would appear.

The logo stays on the welcome page only.

### 6. `TextField` learns kinds instead of a second field

`src/forms/fields/TextField` gains `kind` (`text`, `email`, `password`, `newPassword`, `username`, `code`), `next`
(the field the return key goes to), `onSubmit` and `check` (decision 7). `kind` sets keyboard, capitals, correction and
autofill type per platform. `src/auth/ui/Field.tsx` is deleted.

- **Show and hide:** an eye at the field's right edge. SwiftUI has no reveal on `SecureField`, so the control swaps it
  with a `TextField` on the same native text and gives the new one the focus. Compose changes `visualTransformation`.
  The error icon gives way to the eye on Android, because the right edge holds one thing only; colour and text still
  mark the error.
- **Code:** one field with digits of equal width. It takes a pasted code with spaces: only the digits count, and the
  field's own text is never written back, which would drop keys. The last digit still submits. "Continue" takes a press once a digit
  stands there and answers too few digits with `auth_codeLength8`; a locked code keeps its message without another
  request. The resend is one quiet button that is disabled and counts down while it waits.
- **Placeholders:** the email fields show a sample address, the code its eight digits and the password fields "Your
  password", so that every field of a page looks alike.
- **Email on sign in** uses the user name autofill type, so password managers fill the pair.

Pressing the eye gives the focus from one native field to the other. That is not leaving the field, so no rule shows.

**Buttons.** On iOS a form is one SwiftUI tree, and a second `Host` inside it can lose presses. So there are two parts:
`src/forms/actions/FormButton` for inside a form (SwiftUI `Button`; Compose `Button`, `OutlinedButton`, `TextButton`),
with the props `ActionButton` has today, the small lead text before a link included. `ActionButton` stays for pages
drawn in React Native, the welcome page, the pinned action and the push card, and keeps only the props they use;
`inline` makes it as wide as its label for buttons that share a row. On iOS it puts a
`FormButton` into a `Host`; on Android `FormButton` brings its own, as every Android field does.
`TermsLine` stands in the iOS form inside `RNHostView`, because links
within one SwiftUI text are no elements of their own for a screen reader. The form's scroll does not cancel a press
there, so the line itself ignores one whose finger moved.

`blank()` in `src/auth/message.ts` goes: the form's own check says "required" for an empty field, on every page.
`useSubmit` stays.

**Folders.** `src/forms/` and `src/forms/fields/` are full. `bar.ts`, `CloseButton`, `FormBar` and `FormButton` move
into `src/forms/actions/`; `TextField`, `fieldLook`, `fieldNote` and `useField` into `src/forms/fields/text/`. What the
signed-out flow needs beside its screens goes into `src/auth/signedOut/`.

### 7. The rules move to `packages/shared/src/forms/account.ts`

`usernameSchema`, `passwordSchema` and `normalizePassword` move there with their messages. The web's `schemas.ts`
re-exports them, so no web import changes. The pages read the same schemas: `check` turns the first
issue into the refusal shape that `fieldNote` already shows.

`fieldNote` gains the value the field was left with. A broken rule shows while the text equals it, the same way a
server's refusal shows while the text equals the refused one. An empty value has no broken rule.

Only a username and a new password are checked. An existing password may be older than the rules, and the email's only
judge is the server.

### 8. The grade scale is `src/forms/fields/ChoiceField`

iOS: `Picker` in the segmented style. Android: Expo UI's `SingleChoiceSegmentedButtonRow`. Material now recommends a
connected button group instead, which Expo UI does not have, and its `ToggleButton` cannot take the group's corner
shapes. A copy made of plain boxes would have to bring its own press, selection and screen-reader behaviour. The file
pair keeps the later switch in one place. The default follows the UI language, as on the web.

### 9. What differs from the platforms' guides

Apple ([entering data](https://developer.apple.com/design/human-interface-guidelines/entering-data), [text fields](https://developer.apple.com/design/human-interface-guidelines/text-fields), [managing accounts](https://developer.apple.com/design/human-interface-guidelines/managing-accounts), [alerts](https://developer.apple.com/design/human-interface-guidelines/alerts), [buttons](https://developer.apple.com/design/human-interface-guidelines/buttons)):

| The guide                                                        | This plan                             | Why                                               |
| ---------------------------------------------------------------- | ------------------------------------- | ------------------------------------------------- |
| Check a user name or password before the person leaves the field | On leaving it                         | Decided in #1488; a message while typing is early |
| Check an email address on leaving the field                      | After the press, by the server        | One judge for addresses                           |
| Avoid alerts that only inform                                    | A failure without a field is a dialog | The rule of every form in the app                 |
| Button labels in title case                                      | Sentence case                         | The app's copy on both platforms                  |
| A clear button in text fields                                    | None                                  | The right edge holds one thing only               |
| Delay sign-in as long as possible                                | Sign-in comes first                   | Nothing in the app is public                      |
| Offer a passkey or Sign in with Apple                            | Email and password                    | #1275 adds Apple; passkeys are out of scope       |

Material 3 ([text fields](https://m3.material.io/components/text-fields/guidelines), [buttons](https://m3.material.io/components/buttons/guidelines), [button groups](https://m3.material.io/components/button-groups/guidelines), [app bars](https://m3.material.io/components/app-bars/guidelines)):

| The guide                                                                      | This plan                                                      | Why                                                                              |
| ------------------------------------------------------------------------------ | -------------------------------------------------------------- | -------------------------------------------------------------------------------- |
| A connected button group for a choice                                          | The older segmented button                                     | Expo UI has no button group (decision 8)                                         |
| An error icon in a failing field                                               | The eye stays in password fields                               | One thing at the right edge                                                      |
| A short button at the right, "Forgot password" beside it (its sign-in picture) | A wide button pinned to the bottom, the links below the fields | The same place on every page and on the iPhone, and German labels need the width |
| Supporting text below the field                                                | Inside its fill                                                | The app's field look                                                             |
| Say how required fields are marked                                             | Unmarked means required                                        | The rule of every form in the app                                                |
| Button labels on one line                                                      | They wrap at large text sizes                                  | Nothing may be cut off                                                           |
| A headline in the app bar                                                      | Empty                                                          | The title stands above the fields                                                |

## Risks / Trade-offs

- [Swapping root stacks may keep old history or flash a page] → proved first (1.1), with a fallback in decision 2.
- [iOS clears a secure field at the next key after it was shown and hidden] → seen on the simulator (3.4): the form
  then takes the shorter text, and the dots show it. Writing the old text back mixed it with a replacement.
- [A guard cannot be held by `usePreventRemove`] → a session that ends during a call leaves the page. That is wanted.
- [An unlisted root route would be open signed out] → the Node test in decision 2.
- [Saved passwords are not offered for grnyte's domain until #1276] → the autofill types are set now and start to work
  with it.
- [The other form inputs (#1499) are built in the same folders] → the folder move is a task of its own (2.1), done
  right after the later of the two changes rebases.
