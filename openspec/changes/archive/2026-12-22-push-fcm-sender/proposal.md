# Proposal

## Why

`device_push_tokens` holds Android registrations (#1278), and no code can send to one: the `SENDERS` map in
`push/device/send.server.ts` is empty, so the app's test push answers `delivered: false` and the fan-out (#1281)
has nothing to call for `fcm` rows.

## What Changes

- **Sender.** `push/device/fcm.server.ts` sends one payload to one `fcm` row through Firebase Cloud Messaging's
  HTTP v1 `messages:send`, and is registered as the `fcm` entry of `SENDERS`.
- **Access token.** A service-account JWT (RS256, signed with `jose`) is exchanged at Google's token endpoint for
  an OAuth access token, which is kept for its lifetime, so a batch of sends asks for one token.
- **Message.** `android.notification` carries the title, the body, `tag` (a later notification with the same tag
  replaces the earlier one), `channel_id` and, when the payload has a badge, `notification_count`. `data.pathname`
  carries where a tap goes.
- **Channel.** `PushPayload` gains an optional `channel`, since a tag cannot say whether a directed notification
  is a reaction or a comment. The test push sets it from `channelFor('test')`; the fan-out (#1281) sets the rest.
  A payload without one leaves `channel_id` out, and Android falls back to the app's default channel. The web
  worker ignores keys it does not know.
- **Dead token.** An answer whose FCM error code is `UNREGISTERED` deletes the row in the same send, unless the
  installation has registered a new token into it since. A bare 404
  does not: a wrong project id answers 404 too and would empty the table.
- **Other failures** of a send are recorded with the row id and the answer's status, never the token. A fault of
  the account itself (no usable secret, a refused access token) is recorded once, without a row.
- **Configuration.** `FCM_SERVICE_ACCOUNT` holds the service account's JSON key as base64, since
  `secrets:pull` cannot write a value with a quote in it. While it is unset the sender sends
  nothing, answers `false` and records that once per process.

This is task A4.5 of `add-native-app` (design decision 4).

## Capabilities

### New Capabilities

None.

### Modified Capabilities

None here. The requirements are `notifications/native-push` in `add-native-app`, which this change implements in
part, so it sets `skip_specs`.

## Non-goals

- The APNs sender (#1279) and a contract test of the payload the native app reads.
- The fan-out, digest, cron, the per-transport configured check and the secrets in each environment (#1281).
- Any native code (#1282, #1283).
- A send against the real service: no service account exists yet, so the tests answer for Google.
