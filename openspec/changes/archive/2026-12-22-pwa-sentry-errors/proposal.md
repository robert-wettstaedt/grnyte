# Proposal

## Why

The PWA reports its errors through a remote function with its own text format, and the native app through the
Sentry format. With the ingest in place (#1306) the PWA can send the same format, so both apps report through one
route and either can later point at a Sentry-compatible tracker by changing an address.

## What Changes

- **Envelope sender.** `reportClientError` keeps its once-per-page dedupe and its storm cap, and posts one Sentry
  envelope holding one error event to the ingest instead of calling `logClientError`. The event carries the error
  type, message, stack frames and cause chain, the release, the page address without query or hash, and the user
  agent.
- **Ingest.** It opens the stored text with the event's `scope` tag, so a `[sw]` row stays greppable, and stores the
  user agent of the request itself.
- `logClientError` and `/api/app/v1/client-errors` stay as they are: a tab loaded before the deploy still calls the
  remote function.

This is task F9.1 of `add-native-app` (design decision 23).

## Capabilities

### New Capabilities

None.

### Modified Capabilities

None here. The requirements are `interface/error-reporting` in `add-native-app`, so this change sets `skip_specs`.

## Non-goals

- The Sentry SDK in the PWA, source maps, or sending to an outside tracker.
- Removing the remote function or the app endpoint.
- Any change to the admin errors page.
