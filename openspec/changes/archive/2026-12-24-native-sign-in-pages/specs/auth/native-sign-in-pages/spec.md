# auth/native-sign-in-pages Specification

## Purpose

Decides how the native app's signed-out pages follow each other, what back does on each of them, and when their fields report a mistake.

## ADDED Requirements

### Requirement: Signed-out pages are pages of the system's navigation

In the native app, sign in, create account, reset password, the code and the new password SHALL each be a page with the platform's own back button, back gesture and transition. The welcome choice SHALL be the first page and have no back. Back SHALL go to the page the person came from, except as the requirements below say.

#### Scenario: Back from sign in

- **WHEN** a person opens "Sign in" from the welcome choice and swipes back or presses the system's back button
- **THEN** the welcome choice shows

#### Scenario: Back from the code

- **WHEN** a person who mistyped their address goes back from the code
- **THEN** the page that asked for the code shows, with the address still filled in

#### Scenario: Switching between sign in and create account

- **WHEN** a person switches from sign in to create account and goes back
- **THEN** the welcome choice shows, not sign in

### Requirement: A used code cannot be returned to

Once a code is confirmed and a new password is asked for, back SHALL go to sign in, never to the code. The same SHALL hold when a contested sign-up is sent to reset its password.

#### Scenario: Back from the new password

- **WHEN** a person confirms a reset code and goes back from the new password page
- **THEN** sign in shows

### Requirement: A running request keeps its page

While a request that leads to a next page or signs the person in is running, neither back nor a link on the page SHALL leave it.

#### Scenario: Back during sign-in

- **WHEN** a person presses "Sign in" and swipes back before the answer arrives
- **THEN** the page stays until the answer arrives

#### Scenario: Back while a reset code is requested

- **WHEN** a person asks for a reset code and swipes back before the answer arrives
- **THEN** the page stays, and the code page opens on it when the answer arrives

### Requirement: A link opens nothing that needs an earlier step

While nobody is signed in, a link from outside the app SHALL NOT open any page of the signed-in app, and SHALL NOT open the code or the new password without the step before it. A link to a signed-out page SHALL change nothing in the running app, whether or not a person is signed in, and SHALL start a closed app as any launch does.

#### Scenario: A link to the new password page

- **WHEN** another app opens the new password page's address while nobody is signed in
- **THEN** the page that was open stays, or a closed app starts on the welcome page, and no new password can be entered

#### Scenario: A link to an app page while signed out

- **WHEN** another app opens the address of a page of the signed-in app while nobody is signed in
- **THEN** a signed-out page shows

#### Scenario: A signed-out page while signed in

- **WHEN** another app opens the sign-in page's address while a person is signed in
- **THEN** the app shows what it showed before

### Requirement: Leaving a signed-out page does not ask

Going back from a signed-out page SHALL discard what was typed there without a question, because it is one or two short fields and an email address that is kept where the flow needs it again.

#### Scenario: Back from a filled page

- **WHEN** a person has typed an email and a password on create account and goes back
- **THEN** the welcome choice shows without a question

### Requirement: The profile step has no back

The profile step SHALL show no back control, because the account exists by then. "Sign out" SHALL be its way out.

#### Scenario: Going back on the profile step

- **WHEN** a person on the profile step uses the system's back gesture
- **THEN** no signed-out page shows

### Requirement: The profile step cannot be skipped

An account without a profile SHALL see the profile step again after the app was closed and reopened, and SHALL NOT see a page of the app before it. While the device cannot tell yet whether the account has a profile, the app SHALL show that it is loading. An account whose profile is on the device SHALL see the app at once, also without a connection.

#### Scenario: Reopening the app on the profile step

- **WHEN** a person closes the app on the profile step and opens it again
- **THEN** the profile step shows, with no page of the app before it

#### Scenario: Reopening without a connection

- **WHEN** a person with a complete profile opens the app offline
- **THEN** the app shows at once

### Requirement: A new username or password reports a broken rule on leaving the field

When a person leaves a filled username or new-password field whose text breaks the rules, the field SHALL say which rule, without a request. The message SHALL go when the text changes. A field left empty SHALL say nothing until the action is pressed.

#### Scenario: A short password

- **WHEN** a person types five characters as a new password and moves to another field
- **THEN** the field says how long a password has to be, and nothing is sent

#### Scenario: Passing through

- **WHEN** a person leaves the username field empty
- **THEN** no message shows

### Requirement: The action applies the same rules before sending

Pressing the action SHALL apply the username and password rules first and SHALL send nothing that breaks them. The web and the native app SHALL use the same rules.

#### Scenario: Pressing with a short password

- **WHEN** a person presses "Create account" while the password field still has the focus and holds five characters
- **THEN** the field says how long a password has to be, and nothing is sent

### Requirement: Existing credentials are judged by the server only

The email field and the password of an existing account SHALL report only what the server answers, apart from being empty.

#### Scenario: An old password on sign in

- **WHEN** a person signs in with a password that today's rules would refuse
- **THEN** the app sends it and shows the server's answer

### Requirement: A password can be shown

Every password field SHALL have one control that shows the password as text and hides it again, keeping the text and the keyboard. A screen reader SHALL read what the control does. A password SHALL be hidden again when its page is left or the app goes to the background.

#### Scenario: Showing while typing

- **WHEN** a person presses the control while typing a password
- **THEN** the typed text is readable, the keyboard stays, and typing goes on at the end of the text

### Requirement: A failure shows where it can be fixed

A refusal that names a field SHALL show at that field. A wrong email or password SHALL show at the password field without saying which of the two was wrong. A failure no field can fix SHALL show in a dialog, and closing it SHALL leave the typed text in place.

#### Scenario: Wrong password

- **WHEN** a sign-in is refused because the email or password is wrong
- **THEN** the message shows at the password field and both fields keep their text

#### Scenario: No connection

- **WHEN** a sign-in fails because the phone is offline
- **THEN** a dialog says so, and the page behind it keeps the typed text
