# Proposal

## Why

A sign-up stores the account's email and notification language from the request's language. The native app's calls
carry none, so an account made in a German app starts with English.

## What Changes

- Every call under `/api/app/v1` sends the app's language of the moment as `Accept-Language`.

## Non-goals

- The queue's sender (`/api/sync/mutate`) and the sync stream: nothing there reads a language.
- The settings page, which is its own change (`native-settings`).
- No server change: the server already reads the header through Paraglide's `preferredLanguage` strategy.

## Capabilities

### New Capabilities

- `navigation/native-tabs`: a new account starts with the app's language. The rest of the capability is still
  planned in `add-native-app`.

### Modified Capabilities

None.

## Impact

- `apps/native/src/auth/api.ts` and where it is built, `apps/native/src/sync/native.ts`.
- No route, table, mutator or synced shape changes. The request only gains a header. Nothing here is client-breaking.
