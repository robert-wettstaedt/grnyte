/** When a push is due. What it holds is `@grnyte/shared/push/payload`. Pure, so the cron and a page can share it. */

/**
 * How long a directed event waits before it is announced.
 *
 * Long enough for a quick typo-fix to settle, so somebody who edits your ascent and immediately
 * corrects themselves buzzes you once. The row also has to still be unread: a push for something
 * already seen in-app is the most annoying kind there is.
 */
export const DIRECTED_DEBOUNCE_MS = 2 * 60 * 1000

/**
 * How long the member-removal snackbar offers its Undo, and the one bounded undo in the app.
 * Every other `withUndo` keeps its infinite snackbar because those actions navigate away and the
 * user needs time to find it on the destination screen; this one does not navigate, and its window
 * is also a promise that nothing has been announced yet.
 *
 * The margin below {@link DIRECTED_DEBOUNCE_MS} is the point, not the round number: the cron wakes
 * on a five-minute tick and sends anything past the debounce, so an undo at 119 seconds would race
 * it.
 */
export const MEMBERSHIP_UNDO_MS = 30 * 1000

/** No new broadcast events for this long means the burst is over and the digest can go. */
export const DIGEST_QUIET_MS = 20 * 60 * 1000

/**
 * The ceiling on that wait. A continuously active region never goes quiet, so without this its
 * members would never be pushed at all, which is a silent failure rather than a quiet one.
 */
export const DIGEST_MAX_WAIT_MS = 2 * 60 * 60 * 1000

/**
 * Whether a recipient's queued broadcast events are ready to go out.
 *
 * The quiet period is what turns a forty-minute sector import into one buzz instead of eight; the
 * ceiling is what stops a busy region from being silent forever. Both are measured against the
 * queue itself, so a reader who is caught up has nothing to be ready.
 *
 * `oldestAt`/`newestAt` are epoch millis of the queue's ends, or `undefined` when it is empty.
 */
export function isDigestDue(oldestAt: number | undefined, newestAt: number | undefined, nowMs: number): boolean {
  if (oldestAt == null || newestAt == null) {
    return false
  }

  return nowMs - newestAt >= DIGEST_QUIET_MS || nowMs - oldestAt >= DIGEST_MAX_WAIT_MS
}

/**
 * How many queued events one digest run will look at per person.
 *
 * The digest reports one headline and a count either way, so a longer tail buys nothing and this
 * runs once per subscriber every five minutes. It also bounds the pathological case: a watermark
 * that is far behind (a fresh account, or somebody who had every category switched off for a
 * while) would otherwise pull a region's whole history into memory.
 */
export const DIGEST_SCAN_LIMIT = 500

/** The most directed rows one run reads, oldest first, so a backlog drains over runs instead of loading whole. */
export const DIRECTED_SCAN_LIMIT = 1000

/**
 * How far back from "now" a digest scan stops, so a transaction that has not committed yet cannot
 * be stepped over.
 *
 * `events.created_at` is stamped when the row is written and the row becomes visible when its
 * transaction commits, which is later. A scan that read up to the instant it ran could mark past
 * an event stamped a second ago and still in flight, and a timestamp watermark never goes back for
 * it. Ignoring the last half minute costs a digest nothing (it waits for the region to go quiet
 * anyway) and closes that window for any transaction shorter than this.
 */
export const DIGEST_COMMIT_LAG_MS = 30 * 1000

/**
 * How far a person has already been covered, by push or by their own reading.
 *
 * The higher of the two marks: catching up in the feed silences the push for what was read, and a
 * push that went out does not repeat itself. A missing mark is 0, which is right for an account
 * that has never had either.
 */
export function digestFloor(pushedUpTo: null | number | undefined, seenUpTo: null | number | undefined): number {
  return Math.max(pushedUpTo ?? 0, seenUpTo ?? 0)
}
