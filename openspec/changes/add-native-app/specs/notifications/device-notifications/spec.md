## Purpose

Covers the notifications the native app raises on the phone by itself, without grnyte's server: what the person must know about their unsent work while the app is not on screen.

## ADDED Requirements

### Requirement: A refusal while in the background is announced at once

When the server refuses a queued write while the app is in the background, the app SHALL raise a notification naming what was not saved, in the person's language. Opening it SHALL open the app on that refusal. The in-app notice SHALL stay until dismissed, as for a refusal seen in the app.

#### Scenario: Ascent refused overnight

- **WHEN** a person logged an ascent offline, put the phone away, and the server refuses it while the app runs in the background
- **THEN** a notification names the ascent that was not saved, and opening it shows the refusal in the app

#### Scenario: Refused while on screen

- **WHEN** the server refuses a queued write while the app is in the foreground
- **THEN** no system notification is raised and the refusal shows in the app only

### Requirement: Unsent writes are recalled after a day

When the app leaves the foreground with writes still queued, it SHALL schedule a reminder for one day later saying how many changes have not been sent and asking the person to open grnyte with a connection. Sending the last queued write SHALL cancel the reminder. A newer schedule SHALL replace the older one, so at most one reminder is pending.

#### Scenario: Still offline after a day

- **WHEN** a person logs three ascents without a connection and does not open the app for a day
- **THEN** a reminder says 3 changes have not been sent yet, even if the app never ran in between

#### Scenario: Sent in the background

- **WHEN** the queued writes are all sent before the day is over
- **THEN** no reminder appears

### Requirement: The app raises no notification for pending work that needs no action

The app SHALL NOT raise a notification that only says writes are waiting to be sent, other than the one-day reminder. Pending writes SHALL be shown in the app instead, on each pending item and as a count of changes not sent yet that opens their list.

#### Scenario: Waiting for a connection

- **WHEN** a person logs an ascent offline and leaves the app
- **THEN** no notification appears that day, and the app shows the ascent as pending and counts it among the changes not sent yet

### Requirement: An Android media upload shows its progress

On Android, while a photo or video upload runs outside the foreground, the app SHALL show a notification in the "Uploads and sync" channel with the upload's progress and a way to cancel it. The notification SHALL end when the upload finishes, and a failed upload SHALL say so and offer a retry in the app.

#### Scenario: Video upload with the screen off

- **WHEN** a person starts a video upload and locks the phone
- **THEN** a notification shows the upload's progress until it finishes

#### Scenario: Cancelling from the notification

- **WHEN** a person cancels the upload from its notification
- **THEN** the upload stops and nothing is attached
