## Purpose

Defines who may fetch an image's bytes from grnyte, whether they come from the web with a session cookie or from the native app with its Bearer token, and what an anonymous caller gets.

## ADDED Requirements

### Requirement: A member of the image's region can fetch it

An image SHALL be served to a caller who may read a region the image belongs to. The caller SHALL be recognized by the web's session cookie or by a Bearer access token, and both SHALL grant exactly the same access.

#### Scenario: The app fetches a private photo

- **WHEN** the app requests a private photo of a region the signed-in person is a member of, with its Bearer token
- **THEN** the photo is served

#### Scenario: Same answer on both clients

- **WHEN** the same person requests the same image from the web and from the app
- **THEN** both receive the image, or both are refused

### Requirement: A Bearer token is checked as strictly as on the app API

A Bearer token on an image request SHALL be verified as a token on the app API is, and an invalid, expired or revoked token SHALL be treated as no caller. A request carrying a Bearer token SHALL be judged by that token only, never by a cookie sent with it.

#### Scenario: Revoked session

- **WHEN** the app requests a private image with the token of a session that was signed out
- **THEN** the image is not served

#### Scenario: Token and cookie disagree

- **WHEN** a request carries an invalid Bearer token and a valid session cookie
- **THEN** it is answered as if no one were signed in

### Requirement: Others get only public images, at a reduced size

A caller who cannot read any region the image belongs to SHALL receive it only if the image is public and its parent is not deleted, and then only as a re-encoded smaller size without the original's metadata. A path no image matches SHALL be not found for everyone.

#### Scenario: Shared link

- **WHEN** someone without an account opens a public photo
- **THEN** they receive the smaller re-encoded version, without the original's GPS position

#### Scenario: Private photo, no access

- **WHEN** a signed-in person who is not a member requests a private photo
- **THEN** the photo is not served

### Requirement: Signing out removes the account's images from the phone

Every sign-out in the native app SHALL remove the images it cached for that account, its unfinished upload records and their resume addresses, so the next account on the phone gets an image only after grnyte authorizes it.

#### Scenario: Shared phone

- **WHEN** Alice signs out of the app and Bob, who is not in Alice's region, signs in on the same phone and opens a link to one of Alice's private photos
- **THEN** the photo is requested from grnyte again and is not shown
