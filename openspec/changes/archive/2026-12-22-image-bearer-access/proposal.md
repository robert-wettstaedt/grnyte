# Proposal

## Why

The native app shows photos by fetching `/image/*` with its Bearer token, and that route reads only the web's
session cookie today. So a member gets a private photo on the web and is refused it in the app.

## What Changes

- **Auth hook.** A `/image/` request that carries `Authorization: Bearer` gets the session of that token, verified
  and checked live as on the app API, and its cookies are never read. An invalid, expired or revoked token is no
  caller, also beside a valid cookie. Without the header the cookie path is unchanged.
- The image handler is unchanged: it still decides from the caller's regions.

This is task A5.1 of `add-native-app` (design decision 6).

## Capabilities

### New Capabilities

None.

### Modified Capabilities

None here. The requirements are `media/image-access` in `add-native-app`, which this change implements, so it sets
`skip_specs`. The sign-out wipe in that spec is the app's part (#1294).

## Non-goals

- A Bearer session on any other web route.
- Any native code: sending the header, the image cache and its wipe (#1294).
