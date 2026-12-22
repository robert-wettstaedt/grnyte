# Proposal

## Why

An iPhone registration is stored (#1278), but no code sends to Apple's push service, so the test push and every
later push answer `delivered: false` for an `apns` row.

## What Changes

- **Sender.** `push/device/apns.server.ts` sends one payload to one `apns` row over `node:http2`, and
  `SENDERS` in `send.server.ts` gets its `apns` line.
- **Provider token.** An ES256 JWT signed with `jose` from `APNS_KEY_P8`, `APNS_KEY_ID` and the existing
  `APPLE_TEAM_ID`, reused for 50 minutes per process. While one of the three is unset the sender sends nothing
  and records that once.
- **Request.** `apns-push-type: alert`, `apns-topic` = the row's app ID, `apns-collapse-id` = the payload tag
  (its SHA-256 in hex when over 64 bytes). The host follows the row's `apns_environment`. One connection per
  host is kept and closed after a minute idle, or once a send on it gets no answer in ten seconds.
- **Body.** `aps.alert.title` and `body`, `aps.badge`, `aps.sound: default`, and `body.pathname`, the key the
  app's notification library hands to the tap handler as data. A contract test pins this shape.
- **Answers.** 200 is delivered. 410 deletes the row. Every other answer, `BadDeviceToken` included, is recorded
  with the host and the row id, never the token, and is not retried.

This is task A4.4 of `add-native-app` (design decision 4).

## Capabilities

### New Capabilities

None.

### Modified Capabilities

None here. The requirements are `notifications/native-push` in `add-native-app`, so this change sets
`skip_specs`.

## Non-goals

- The FCM sender (#1280), and the fan-out, digest, cron, the per-transport configured check and the secrets
  (#1281).
- Pinning the FCM message or the channel ids: the FCM body belongs with its sender, and
  `packages/shared/src/push/channel.test.ts` already pins the channel ids.
- Any native code (#1282, #1283).
