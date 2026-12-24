# Tasks

Paths are under `apps/native/` unless they start with another folder. (new), (edit) and (delete) mark each file.

## 1. Prove the navigation

- [x] 1.1 A throwaway route tree on the iPhone simulator: two root stacks as in design decision 2. Verify: signing in
      and out switches them; back never crosses over; a link to the other side, to `_sitemap` and to an unknown path
      opens nothing it should not; setting the code step and opening the guarded code page in one handler
      works; a held page stays on back. Write the result
      under this task and delete the code. If it fails, take the fallback in decision 2 and correct the design first.
      Result, on the iPhone simulator with the real route tree (tasks 4.7 and 4.8 built first, around the old
      screens): the two stacks switch on sign-in and sign-out and neither keeps a page of the other; the system back
      button works between the signed-out pages; a link to the feed, a photo, the code page or the new password
      changes nothing while signed out, and a link to the sign-in page changes nothing while signed in; setting the
      code step and opening the code page in one handler works. Three things the router does that the design did
      not expect: its own `_sitemap` and not-found pages open while signed out unless the app has own files for
      them, which the guard then covers; after a sign-in the stack lands on `index`, picked by file order and not
      by the order the layout lists; and `Redirect` on that page never runs there, because it waits for a focus
      that does not come, so `index` replaces itself in a plain effect. The hold on back during a request is
      checked with the new pages in group 5.

## 2. Room and rules

- [x] 2.1 Move files only, no change in behaviour: `src/forms/actions/` and `src/forms/fields/text/` (new folders).
      The one other edit is the path list in `src/stories.test.ts`.
      Verify: `npm run check`, tests and `lint:health` pass, the diff shows renames.
- [x] 2.2 `packages/shared/src/forms/account.ts` (new), its test first and seen red: both ends of each length, spaces
      around a password, 72 bytes with multi-byte letters, a decomposed letter, a username's first character.
      `apps/web/src/lib/components/forms/validation/schemas.ts` (edit) re-exports it. Verify: the new test, and the
      web's own schema tests unchanged.
- [x] 2.3 `src/forms/fields/text/fieldNote.ts` (edit): the value a field was left with. Test first: a broken rule after
      leaving, gone when the text changes, nothing for an empty field, the server's refusal before the rule.

## 3. Fields and buttons

- [x] 3.1 `src/forms/useFormCheck.ts` (new) out of `FormScreen.tsx` (edit). Verify: the sample form still focuses the
      first failing field and shows its dialog on the simulator.
- [x] 3.2 `auth_passwordShowLabel` and `auth_passwordHideLabel` in `packages/shared/messages/en.json` and `de.json`
      (edit). Verify: `packages/shared/src/i18n/messages.test.ts`.
- [x] 3.3 `TextField.tsx` and `TextField.android.tsx` (edit): `kind`, `next`, `onSubmit`, `check`. A story for each
      kind. Verify on the simulator: keyboard type, return key and autofill bar of each.
- [x] 3.4 The eye in both files, with a story shown and one failing. Verify on the simulator: typing goes on after show
      and hide, and pressing the eye on a half-typed new password shows no rule.
- [x] 3.5 A password hides again when its page is left and when the app goes to the background. Verify on the
      simulator, with the app switcher's picture.
- [x] 3.6 `src/forms/fields/ChoiceField.tsx`, `.android.tsx` and story (new). Verify: both options in the story, and
      VoiceOver reads the chosen one as selected.
- [x] 3.7 `src/forms/actions/FormButton.tsx`, `.android.tsx` and story (new); `src/auth/ui/ActionButton.tsx` (edit)
      hosts it; its props are narrowed in 4.6. Stories for filled, outlined, quiet and busy. Verify: the push card, whose two buttons share a row.
- [x] 3.8 `FormBody` on both platforms (edit): optional `subtitle`, and the header height with a default outside a
      navigator. Verify: its story, which stands outside a navigator, renders on Android.

## 4. Pages and flow

- [x] 4.1 `src/auth/signedOut/next.ts` (new), test first: every row of the table in design decision 4, the address
      carried back, and nothing while a call runs.
- [x] 4.2 `src/auth/ui/AuthPage.tsx` (edit) on `FormBody` and `useFormCheck`, with `SignInScreen.tsx` (edit) as its first
      user: both fields in one `FieldGroup`, a wrong email or password at the password field. Verify: a story per state. The other pages do
      not draw on iOS until 4.5, and no dialog shows before 4.8.
- [x] 4.3 `ForgotPasswordScreen.tsx` and `NewPasswordScreen.tsx` (edit). Verify: their stories.
- [x] 4.4 `CodeScreen.tsx` (edit). Verify: stories for too few digits, a wrong, an expired and a locked code; a locked
      code sends no request.
- [x] 4.5 `ProfileScreen.tsx` (edit) with `ChoiceField`. Test first: the default scale for `de` and `en`. Verify: its
      story. Comment on #1435 what is left of it.
- [x] 4.6 `src/auth/ui/Field.tsx`, its story, `blank()` and its own tests in `message.test.ts` (delete); `ActionButton.tsx` (edit)
      keeps only the props the welcome page and the push card use. Verify: `lint:unused`, `npm run check`.
- [x] 4.7 `src/app/signed-out/` and the two contexts in `src/auth/signedOut/` (new): layout, guards, `ConfirmHost`,
      pages. Verify: `npm run check`; the pages can be reached only after 4.8, which drives them.
- [x] 4.8 `src/start/SignedOutStack.tsx` (new, `ROUTE_ONLY` in `src/stories.test.ts`) holds the signed-out root stack, `src/start/routes.ts` (new) its
      route list, so that Node can read it; `src/app/_layout.tsx` and `src/start/AppStack.tsx` (edit) use the two stacks. Test first: every root route is
      named in the signed-out stack, seen red with `media/index` removed. `SignedOut.tsx` and its story (delete).
      Verify on the simulator: sign in, sign out, a session that ends by itself, each row of decision 4, back during a reset request, a language
      change on the code page, a link to the new password page after going back from it, and the reset page
      opened from sign in after a contested sign-up and after a contested reset code. What was not driven is under
      Discovered.
- [x] 4.9 Plan and docs (edit): `openspec/changes/add-native-app/design.md` decision 15; its
      `specs/navigation/back-navigation/spec.md`, which exempts the signed-out pages from the question;
      `apps/native/AGENTS.md`, the lines on `AuthPage`, on keyed pages, on the folders and on the field kinds. Verify:
      `openspec validate add-native-app --strict`.

- [x] 4.10 `src/start/Screens.tsx` (edit): after a restart an account without a profile sees the profile step, never the
      app first. Until the account's own rows have synced and none of them is on the device, the loading state shows; a
      row on the device opens the app at once, offline too. Test first: the pure decision (new file in `src/start/`).
      Verify on the simulator: close the app on the profile step and reopen it, with and without a connection.

## 5. Checks

- [x] 5.1 iPhone simulator, each scenario of `specs/auth/native-sign-in-pages`, with a new account, a reset, a
      contested sign-up and no connection. The contested sign-up only up to its mail, see Discovered.
- [x] 5.2 Android phone: the same with the system's back gesture and back button, and saving a password.
- [x] 5.3 The verification matrix of `/grnyte-verify-native`: dark, German, largest text, landscape, tablet,
      VoiceOver (from the accessibility tree, not by ear), TalkBack.
- [x] 5.4 The web's create-account and profile pages at 375x667 and 1280x800: a short password and a bad username still
      show their messages, as `schemas.ts` changed.
- [x] 5.5 The sweep over the touched paths: prettier, eslint, tests of the three packages, typecheck, `expo export` for
      both platforms, `lint:unused`, `lint:duplication`, `lint:health`.

## Discovered

- [later] The grade scale on Android as Material's connected button group, once Expo UI has one or as a component of
  our own: a follow-up issue.
- [later] The welcome page with a subtle moving background: a follow-up issue, with a sketch.
- [blocks-PR] In dark mode the pinned action stood on a lighter band than the form: it now takes the form's own
  system background. Done.
- [blocks-PR] At the largest text the welcome page's buttons covered its logo and the name broke in two: the page
  scrolls and the name shrinks to the width. Done.
- [blocks-PR] On Android the profile step's field asked for the focus before Compose had it on screen, which raised an
  error: the focus waits a moment. Done.
- [blocks-PR] On iOS an address typed fast and left with the return key could lose its last letters: the field showed
  them, the form did not get their change. The field now reads its own text when it is left. Done.
- [blocks-PR] After a contested sign-up the first password led to the spinner, not to the profile step: the flow now
  sees that a sign-up ends there too. Done.
- [blocks-PR] The code field takes large, spaced, monospaced digits in the middle, as the web's. Done.
- [blocks-PR] A link into the signed-out pages could leave a page with no way back, on a cold start or during the
  profile step: such links are now turned away in `src/app/+native-intent.ts`. Done.
- [blocks-PR] A scroll that started on a terms link in an iOS form opened the browser: a press whose
  finger moved no longer counts. Done.
- [blocks-PR] A new password typed fast, shown and hidden by leaving the app could be saved without its last letter:
  the field hands over its own text whenever it is left or swapped. Done.
- [blocks-PR] Deleting back to a refused code sent it again: a code is sent by itself once only. Done.
- [blocks-PR] A link to a page the app does not have threw a signed-in reader to Explore: they stay where they were. Done.
- [blocks-PR] A code pasted with a space lost its last digit, and typing after hiding a password could mix old and new
  text. Done.
- [blocks-PR] A terms link did nothing for a screen reader on Android, whose press has no position: only a measured move
  blocks the press now. Done, tried with TalkBack.
- [blocks-PR] On Android the pinned action stood behind the keyboard when a page opened with the keyboard already up:
  the form now reads where the keyboard is, not only its events. Done.
- [blocks-PR] On Android the code's example digits stood left and tight, unlike the typed ones. Done.
- [blocks-PR] On Android a question with its link was cut off at the largest text in German: it wraps now. Done.
- [blocks-PR] On Android the pinned action was narrower than the fields on a tablet. Done.
- [blocks-PR] On an iPad the form and its pinned action were as wide as the window: both stop at 672 points now, and
  the action keeps the system's margin, so that it lines up with the fields. Done.
- [blocks-PR] On iOS a shown password's field is a point higher than a hidden one's, so the eye moved what stands
  below: the row keeps the higher one's height, scaled with the text size. Done.
- [blocks-PR] On Android the back arrow had no ground, unlike the app's other bar buttons: it is the round button now.
  Done.
- [blocks-PR] On Android the welcome page's two buttons stood further apart than on iOS, because Material's button
  keeps touch area around what it draws. Done.
- [blocks-PR] The code's example digits read as a code that is already there: they are fainter on both platforms. Done.
- [later] On Android the password manager offers to save after a sign-in and after a reset, but not after a sign-up:
  its page leaves for the code before the account exists. #1276 covers saved passwords.
- [later] On iOS keys typed faster than a render can reach the form late, so a complete code then waits for "Continue".
  Not seen with one key at a time, nor with a code pasted on the simulator; a code filled in from Mail is to be tried on
  a real iPhone.
- [later] A development build warns about `onAnimatedValueUpdate` when the signed-in app starts, with no signed-out page
  involved. Its source was not traced.
- [later] #1515 and #1516 are the two follow-up issues named above.
- [you] Not driven: a session that ends by itself, and a language change on the code page (iOS restarts the app for
  it). A contested sign-up ended in "We could not send the mail" on a local server without a mail key, so its mail and
  the pages after it were not seen.
- [you] The web's profile page was not driven with a bad username: its rule is the shared one that
  `packages/shared/src/forms/account.test.ts` covers. The create-account page shows the short-password message at
  both sizes.
