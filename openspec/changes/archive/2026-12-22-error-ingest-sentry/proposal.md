# Proposal

## Why

The native app reports errors through the Sentry SDK, and grnyte has no endpoint that reads the Sentry format. The
app's error reporting (#1307) and the PWA's move to the same format (#1308) both wait for one.

## What Changes

- **Ingest route.** `POST /api/1/envelope/`, the path a DSN of `https://<key>@<origin>/1` implies. It reads a Sentry
  envelope, keeps its `event` items and writes each as a `client_error_logs` row with `source: 'client'`. Every
  other item is skipped unread.
- **Limits.** The DSN's public key is checked. The body is read as a stream and refused above a cap counted after
  gzip decompression. Repeats fold through `noteFailure`, as server errors do. The request rate limit is the
  existing hook.
- **Identity.** A row is linked to an account only from the web session of a same-origin request. Nothing in the
  report names the account, and a native app report carries no cookie.
- The existing `logClientError` remote and `/api/app/v1/client-errors` stay as they are.

This is tasks F7.1 and F7.2 of `add-native-app` (design decision 23).

## Capabilities

### New Capabilities

None.

### Modified Capabilities

None here. The requirements are `interface/error-reporting` in `add-native-app`, whose ingest and flooding
requirements this change implements, so it sets `skip_specs`.

## Non-goals

- The Sentry SDK in the app, source maps and symbolication (#1307).
- The PWA sending envelopes (#1308).
- A schema change, or any change to the admin errors page.
