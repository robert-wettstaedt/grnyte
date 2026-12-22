/**
 * The push contract: what a payload holds.
 *
 * Pure, and imported by BOTH the sender and the web's `src/sw.ts`, which is the point. A service worker
 * parsing a shape the server does not produce is the failure mode 1.0 shipped with, and it is
 * invisible: the push arrives, the parse throws, and nothing appears.
 */

import type { PushChannel } from '#push/channel'

/** Groups every digest into one OS notification, so a new one replaces the last rather than
 *  stacking. A digest is a complete restatement, never an addition. */
export const DIGEST_TAG = 'digest'

/** Its own tag per row, so two directed events do not replace one another. */
export const directedTag = (notificationId: number): string => `notification:${notificationId}`

export interface PushPayload {
  /**
   * Unread directed notifications, as the server counted them. The service worker sets the app
   * badge from this rather than from how many OS notifications happen to be lying around: those
   * are two different numbers, and only this one is the inbox.
   */
  badge?: number
  body?: string
  /** The Android channel it posts to; the web ignores it. */
  channel?: PushChannel
  /** Where a tap goes. `notificationclick` routes on it. */
  pathname?: string
  tag: string
  title: string
}

/**
 * Hand-rolled rather than a Zod schema, and the reason is weight, not taste.
 *
 * This is the only runtime validation the service worker does, and the sender never validated at
 * all (it constructs the payload from typed values). Importing Zod for it put the whole library,
 * localized error messages for every locale included, into `sw.js`: 309 KB minified, for five
 * fields. A worker script is re-parsed every time the browser starts it, which it does aggressively,
 * and re-downloaded on every deploy, on exactly the low-end phones this feature exists for.
 *
 * Deliberately permissive about extra keys, where Zod's `parse` would strip them: nothing downstream
 * reads a field it does not know about, and a sender one release ahead should still buzz the phone
 * rather than go silent.
 */
export function isPushPayload(value: unknown): value is PushPayload {
  if (typeof value !== 'object' || value === null) {
    return false
  }

  const payload = value as Record<string, unknown>

  return (
    typeof payload.tag === 'string' &&
    typeof payload.title === 'string' &&
    (payload.badge === undefined || typeof payload.badge === 'number') &&
    (payload.body === undefined || typeof payload.body === 'string') &&
    (payload.pathname === undefined || typeof payload.pathname === 'string')
  )
}
