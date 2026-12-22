# Proposal

## Why

The app registers installations in `device_push_tokens` and both senders exist (#1279, #1280), and nothing calls
them outside the test push: directed pushes, digests and admin alerts still go to `push_subscriptions` alone, and
the cron does nothing for a deployment that has an APNs or FCM secret and no VAPID pair.

## What Changes

- **Fan-out.** `push/deliver.server.ts` holds `recipientsFor(userFks)` and `deliver(recipients, userFk, payload)`: one
  payload to all of a person's web subscriptions and app installations. Directed pushes, digests and admin alerts
  call it. It lives beside `push.server.ts` and not in it, because both senders import `notePushFailure` from
  there and a fan-out in the same file would close an import cycle.
- **Send-side rows.** `push/device/rows.server.ts` takes the row type, `deleteDeadToken` and `liveDeviceTokens`
  out of `tokens.server.ts`: that file's request imports reach the admin alerts, which now reach the senders.
- **Channel.** `deliver` takes a payload whose `channel` is set, so the type refuses a call without one. Directed
  rows take theirs from `channelFor(sourceType)`, digests `digest`, admin alerts `admin`.
- **Session end.** `recipientsFor` reads installations through `liveDeviceTokens`, which deletes the rows whose
  session is gone in one statement before reading.
- **Digest recipients** are the people with a row on a configured transport: a web subscription while VAPID is
  set, an installation with a live session while its transport's secret is set. Still inner-joined to `user_settings`.
- **Starting line.** A person's first way to be reached, a browser or an installation with a live session, sets
  both digest marks to now, so nobody is sent the region's backlog and a second device moves nothing.
- **Ended sessions.** The cron deletes every installation whose session ended at the start of a run.
- **Unset transports are not asked.** `recipientsFor` returns only rows on transports whose secret is set, so no
  sender records a missing key for a transport left off on purpose.
- **Per transport.** `pushTransports()` answers for VAPID, APNs and FCM separately. The cron sends directed pushes
  and digests when any is configured; each sender already skips while its own secret is unset.
- **Wrong key file.** `FCM_SERVICE_ACCOUNT` counts as set only when it decodes to a key with the three fields
  the sender reads.
- **Nothing burnt.** A person whose rows are all on unset transports keeps their directed rows unstamped and is
  not a digest recipient, so their watermark stays. A person with no row at all is stamped as today.
- **Secrets.** `APNS_KEY_P8` and `APNS_KEY_ID` in `.env.example`; all three in `deployment/SECRETS.md`, with
  `FCM_SERVICE_ACCOUNT` named as an account that holds the FCM sending role alone.
- **Privacy page.** Section 2.5 and the table in section 4 say that a notification to the app passes its title
  and text to Apple or Google, in English and German.

This is tasks A4.6 to A4.8, A4.10 and A4.11 of `add-native-app` (design decision 4).

## Capabilities

### New Capabilities

None.

### Modified Capabilities

None here. The requirements are `notifications/native-push` in `add-native-app`, which this change implements in
part, so it sets `skip_specs`.

## Non-goals

- Any native code (#1282, #1283).
- The secrets themselves in each environment: they are the owner's to create.
- A send against the real services: no key exists yet, so the tests answer for Apple and Google.
- Changing FCM's message type.
