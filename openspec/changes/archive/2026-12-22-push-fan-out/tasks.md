# Tasks

Server tests run in `apps/web` with `npx vitest run --project server <files>` against a throwaway database.

## 1. Fan-out

Seam: `deliver(recipients, userFk, payload)` over real rows, with the three senders replaced. It catches who is sent what
and which rows are dropped; it misses what a push service does with it, which the sender tests hold.

Test first, one at a time, in `apps/web/src/lib/entities/feed/notification/push/deliver.server.test.ts` (create).

To remove: `sendPushToUser` and `subscriptionsFor` in `push.server.ts` and their tests, once nothing calls them.

- [x] 1.0 `push/device/rows.server.ts` (create) takes `DevicePushToken`, `deleteDeadToken` and `liveDeviceTokens`
      out of `tokens.server.ts`, whose request imports would close an import cycle through the admin alerts.
      Verify `npm run lint:unused` reports no cycle.

- [x] 1.1 `push/deliver.server.ts` (create): `recipientsFor` and `deliver(recipients, userFk, payload)`. Verify one payload reaches a person's
      web subscription and installation with the same title and tag, and that another person's rows get nothing.
- [x] 1.2 Verify an installation whose session is gone is deleted and not sent to. Seen red by dropping the delete.
- [x] 1.3 Verify `deliver` answers `true` when one transport took it and `false` for a person with no row.
- [x] 1.4 `directed.server.ts`, `digestRun.server.ts`, `adminAlert.server.ts` (modify) call `deliver` with a
      channel. Verify a mention carries its source type's channel, a digest `digest`, an admin alert `admin`, and
      a switched-off group reaches neither transport.

## 2. Digest recipients

- [x] 2.1 `digestRun.server.ts` (modify): recipients from the rows on configured transports. Verify an app-only
      person with unseen activity gets a digest and their watermark moves once.

- [x] 2.2 `tokens.server.ts` (modify): a person's first push target starts their digests at the newest event,
      through `startDigestsNow` in `delivery.server.ts`, which the web subscription shares. Verify in
      `apps/web/src/routes/api/app/v1/push/push.server.test.ts` that a first registration moves both marks and
      a later one moves neither. Seen red by dropping the call.
- [x] 2.3 The cron deletes ended installations first (`deleteEndedInstallations`), and `recipientsFor` leaves out
      rows on unset transports. Verify both in the cron and fan-out tests.

## 3. Per-transport configuration

Test first in `apps/web/src/routes/api/tasks/notifications/notifications.server.test.ts` (modify).

- [x] 3.1 `isApnsConfigured`, `isFcmConfigured` beside their senders and `pushTransports()` in `deliver.server.ts`.
      The cron (modify) runs directed and digests when any is set. Verify VAPID only, APNs and FCM only, and none
      (mail only, as today).
- [x] 3.2 Verify a person whose only row is on an unset transport keeps their directed row unstamped and their
      digest watermark, and that a person with no row is stamped as today. Seen red by dropping the filter.

## 4. Secrets and privacy page

- [x] 4.1 `apps/web/.env.example` and `deployment/SECRETS.md` (modify): `APNS_KEY_P8`, `APNS_KEY_ID`,
      `FCM_SERVICE_ACCOUNT`.
- [x] 4.2 `privacy.en.html` and `privacy.de.html` (modify). Verify both locales render the passage through
      `renderLegal`, which is what the page calls.

## 5. Verification sweep

- [x] 5.1 Over the touched paths: `npx prettier --write`, `npx eslint`, the push and cron tests, the typecheck,
      `npm run lint:unused`, `lint:duplication` and `lint:health`. Verify all clean.
