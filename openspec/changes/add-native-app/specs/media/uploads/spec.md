## Purpose

Defines how a photo or video upload started in the native app keeps going when the person leaves the app, and how it is completed after an interruption, so an upload is not lost to a locked phone.

## ADDED Requirements

### Requirement: The app uploads the original file

A photo or video SHALL be uploaded as the file the person picked or captured, without resizing, recompressing, or removing its metadata, within the same type and size limits as the web. Conversion and the smaller sizes SHALL stay the server's work.

#### Scenario: A HEIC photo

- **WHEN** a person attaches a HEIC photo from their iPhone
- **THEN** the server receives the HEIC file and shows it as it does for a HEIC uploaded on the web

#### Scenario: Location in the photo

- **WHEN** a person adds a photo carrying its GPS position to a topo
- **THEN** the topo editor can estimate the block's location from it, as on the web

### Requirement: An upload continues when the app leaves the foreground

A photo upload SHALL continue while the app is in the background or the phone is locked. A video upload SHALL continue there on Android; on iOS it SHALL pause and resume when the app returns. Leaving the app SHALL NOT cancel an upload.

#### Scenario: Locking the phone

- **WHEN** a person starts uploading a photo and locks the phone before it finishes
- **THEN** the photo is attached once the upload completes, without the person reopening the app

#### Scenario: Video on iOS

- **WHEN** a person starts a video upload on an iPhone and switches to another app
- **THEN** the upload resumes from where it paused when they return to grnyte

### Requirement: An interrupted upload is completed or resumed on the next start

The app SHALL keep a record of each upload until it is attached. On the next start after an interruption, a transfer that finished SHALL be attached, and a video transfer that did not SHALL resume from where it stopped. An upload that cannot be completed SHALL show as failed with a retry.

#### Scenario: App closed by the system

- **WHEN** the system ends the app after a photo transfer finished but before it was attached
- **THEN** the photo is attached when the app next starts

#### Scenario: Video resumes

- **WHEN** the system ends the app halfway through a 500 MB video
- **THEN** the next start continues the transfer from about where it stopped, not from the beginning

### Requirement: An unfinished upload is not kept for ever

An upload that is not attached within a day of its transfer SHALL be treated as failed on the device, and the server SHALL discard its staged file as it does for the web.

#### Scenario: Opened two days later

- **WHEN** a person reopens the app two days after an upload was interrupted
- **THEN** the upload shows as failed with a retry, and no orphaned file stays on the server
