# Proposal

## Why

The native app receives pushes through Apple's and Google's services, which address a phone by a device token.
grnyte has nowhere to keep such a token and no route an app can hand one to, so nothing the senders (#1279,
#1280) and the fan-out (#1281) need exists yet.

## What Changes

- **Table.** A server-only `device_push_tokens`: one row per app installation, with its token, transport,
  platform, app ID, app version, Apple environment, and the account and session that registered it. RLS on with
  no policy, in no stream. The account's rows go with the account through the foreign keys.
- **Register** (`push/register`, Bearer). Stores or replaces the installation's row. A row another installation
  holds for the same token or the same session is deleted first, so a token moves to the account now registering
  it and a session never holds two rows. An app ID outside `APP_BUNDLE_IDS` is refused and stores nothing.
- **Unregister** (`push/unregister`). With a token in the body it deletes that token's row, Bearer or not, so an
  offline sign-out can unregister on the next start. With a Bearer and no token it deletes the calling session's
  row.
- **Test** (`push/test`, Bearer). Sends the web's test notification to the calling session's row of the named
  installation and answers whether the push service accepted it. No transport has a sender yet, so it answers
  `delivered: false` until #1279 and #1280 add theirs.
- **Session end.** Reading an account's rows first deletes those whose session GoTrue no longer holds, in one
  statement. The test route reads through it, and the fan-out (#1281) will.
- No answer of any of the three routes carries a token or an installation id.

This is tasks A4.1 to A4.3 and A4.9 of `add-native-app` (design decisions 4 and 8).

## Capabilities

### New Capabilities

None.

### Modified Capabilities

None here. The requirements are `notifications/native-push` in `add-native-app`, which this change implements in
part, so it sets `skip_specs`.

## Non-goals

- Sending to Apple or Google (#1279, #1280), and the fan-out, digest and cron (#1281).
- Any native code (#1282, #1283).
- `last_seen_at`: nothing reads it, so the column is not created.
- Applying the migration to a shared or deployed database.
