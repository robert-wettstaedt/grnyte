## Purpose

Delivers grnyte's server-sent notifications to the native app through Apple's and Google's push services, and keeps each phone's push registration tied to the person and session signed in on it.

## ADDED Requirements

### Requirement: A signed-in app registers its installation for push

After sign-in, once the person has allowed notifications, the app SHALL register its push token with grnyte together with a stable installation id, its platform, its app version and, on iOS, whether the token belongs to Apple's sandbox or production service. A token that changes SHALL replace the installation's old token. Registering again SHALL NOT create a second row for the same installation.

#### Scenario: First registration

- **WHEN** a person signs in on a new phone and allows notifications
- **THEN** grnyte holds one push registration for that installation, owned by that person

#### Scenario: Token rotates

- **WHEN** the operating system hands the app a new push token
- **THEN** the installation's registration carries the new token and the old token receives nothing further

#### Scenario: Notifications not allowed

- **WHEN** a person declines the system's notification prompt
- **THEN** no registration is stored and the app's notification settings show that notifications are off on this phone

### Requirement: A push registration belongs to the session that made it

Each registration SHALL record the session that registered it. When that session ends, by signing out in the app, by "Sign out" for that device, by "Sign out other devices", or by any account change that signs other devices out, grnyte SHALL delete the registration, so the phone receives no further pushes for that person.

#### Scenario: Signed out from another device

- **WHEN** a person signs out their phone from "Signed-in devices" on the web
- **THEN** the phone receives no further pushes for them, even if the app is never opened again

#### Scenario: Signing out offline

- **WHEN** a person signs out in the app without a connection
- **THEN** the phone receives no further pushes for them once grnyte learns the session ended

### Requirement: A token moves to the account signed in on the phone

When an installation registers a token that is already registered to another account, the registration SHALL move to the account now registering it. Only a caller presenting the token itself SHALL be able to register it. grnyte SHALL never return a token or installation id to any client.

#### Scenario: Shared phone

- **WHEN** Alice signs out of the app and Bob signs in on the same phone
- **THEN** pushes for Bob arrive on the phone and pushes for Alice do not

#### Scenario: Reading registrations

- **WHEN** any client reads or syncs data about push registrations
- **THEN** no token, endpoint or installation id is in the answer

### Requirement: Every notification the web gets by push reaches the app

Every notification grnyte sends by push to the web SHALL also go to each of the recipient's registered app installations, with the same title, body, grouping tag, unread badge and the same preference switches gating it. A notification sent to the app SHALL NOT depend on the person also having a web subscription.

#### Scenario: A mention

- **WHEN** someone mentions a person who has push on in the app only
- **THEN** a notification with the same title the web would show arrives on their phone

#### Scenario: A switched-off group

- **WHEN** a person has turned off comment notifications for their account
- **THEN** no comment notification is pushed to any of their devices

#### Scenario: Digest for an app-only person

- **WHEN** a person with push on in the app and no web subscription has unseen activity in their regions
- **THEN** the digest is pushed to their phone as it would be to a browser

### Requirement: The app can send itself a test notification

The app's notification settings SHALL offer a test notification that is pushed to this installation only and reports whether the push service accepted it. It SHALL NOT reach the person's other phones or browsers.

#### Scenario: Testing on one phone

- **WHEN** a person sends a test notification from the app on their iPhone
- **THEN** it arrives on that iPhone only, and the app says the push service accepted it

### Requirement: A later notification with the same tag replaces the earlier one

A notification SHALL carry its tag to the device so that a newer notification with the same tag replaces the older one on the phone, as the digest does on the web.

#### Scenario: Two digests

- **WHEN** a second digest is pushed while the first is still on the phone
- **THEN** only the second digest is shown

### Requirement: Opening a notification opens its screen in the app

Opening a notification SHALL open the app on the screen the notification's web link names, with the same query (a comment, a media item) applied. A link the app has no screen for SHALL open the app's notification inbox.

#### Scenario: A ready video

- **WHEN** a person opens the notification that their uploaded video is ready
- **THEN** the app opens that video in the media viewer

#### Scenario: A screen the app does not have yet

- **WHEN** a person opens a notification whose link names a screen the app does not have
- **THEN** the app opens its notification inbox

#### Scenario: Opening from a cold start

- **WHEN** the app is not running and a person opens a notification
- **THEN** the app starts on that notification's screen, not on its home screen

### Requirement: The app icon badge shows the unread count

The app icon badge SHALL show the person's unread notification count, capped as on the web, set by each push and by the app whenever it reads the count. It SHALL clear when the count is zero and when the person signs out.

#### Scenario: Reading the last notification

- **WHEN** a person reads their last unread notification in the app
- **THEN** the badge clears

### Requirement: A dead token is removed when the push service reports it

When Apple or Google answers a send by saying the token is no longer registered, grnyte SHALL delete that registration at once. A token refused as belonging to the other Apple service SHALL be recorded and not retried against the same service.

#### Scenario: App uninstalled

- **WHEN** a person uninstalls the app and grnyte next pushes to them
- **THEN** that installation's registration is deleted and their other devices still receive the push

### Requirement: Android channels mirror the notification groups

On Android, notifications SHALL be posted to channels: one per directed switch (directed, reactions, comments), one "Digest" channel for the digest and the test notification, "Uploads and sync", and, for app admins, "Admin". Each notification SHALL go to exactly one channel, so a person can silence it in Android's settings.

#### Scenario: Silencing reactions on the phone

- **WHEN** a person turns off the reactions channel in Android's settings
- **THEN** reaction notifications no longer appear on that phone

#### Scenario: Silencing the digest

- **WHEN** a person turns off the Digest channel in Android's settings
- **THEN** no digest appears on that phone, and directed notifications still do

### Requirement: A channel turned off in Android shows as off in the app

When a channel, or all of the app's notifications, are off in Android's settings, every app switch that channel serves SHALL show as off and not changeable, with a note and a control that opens that channel's Android settings. The account's preference SHALL NOT change because of it. The app SHALL read the channels again on every return to the foreground.

#### Scenario: Digest channel off

- **WHEN** a person turns off the Digest channel in Android's settings
- **THEN** the ascents, community and guidebook edits switches all show as off with the note

#### Scenario: Muted on Android, on elsewhere

- **WHEN** a person has comments on for their account but has turned off the comments channel on their Android phone
- **THEN** the app shows the comments switch off with the note, and their iPhone and web still receive comment notifications

#### Scenario: Turned back on

- **WHEN** the person opens Android's settings from the note, turns the channel on and returns to the app
- **THEN** the switch shows the account's preference again and can be changed

### Requirement: A phone without push service still catches up

On a phone where the push service is unavailable, the app SHALL NOT register for push and SHALL show that background notifications are not available on this phone. The inbox and the badge SHALL catch up when the app opens.

#### Scenario: Android without Google Play services

- **WHEN** a person uses the app on an Android phone without Google Play services
- **THEN** no push registration is attempted, the notification settings say background notifications are not available on this phone, and new notifications appear in the inbox when the app opens
