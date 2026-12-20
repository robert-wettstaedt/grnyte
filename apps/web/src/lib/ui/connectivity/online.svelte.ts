import { browser } from '$app/environment'
import { base } from '$app/paths'
import { RECONNECT_HOLD_MS, type ConnectionName } from '$lib/sync/resource/connection'

/**
 * Whether the app can reach anything.
 *
 * Two signals, because neither is sufficient on its own.
 *
 * `navigator.onLine` is only trusted when it is **false**, and as a hint even then: false positives
 * happen constantly, false negatives are rare rather than impossible. A joined wifi with no route, a
 * captive portal, and a bar of signal with no usable data all read as online, and the last one is the
 * normal state at a crag, which is the whole case this app exists to serve. It is also true on a fresh document load with the network
 * already dead: the flag only flips when the `offline` event fires, and a page that was not open to
 * hear it starts out believing it is connected. That is why a refresh behaves differently from
 * toggling the network on an open tab, and it is not something a listener can fix.
 *
 * So the second signal is the sync connection, reported in by `powersync/db/db.svelte.ts`. The sync is
 * the only thing in the app continuously trying to reach a server, and it knows within one retry
 * whether that works. When it has been unable to connect for {@link RECONNECT_HOLD_MS}, we are offline no
 * matter what the browser claims.
 *
 * That hold is far too slow to be the answer at startup, though: it leaves several seconds in which
 * an offline page renders as if it were merely loading, which is the window where a reference shows
 * its raw `!blocks:12!` token and the save button spins. So a third signal runs once at boot, see
 * {@link probeReachability}, and settles it in about a millisecond.
 *
 * The known cost: a sync-server outage on a perfectly good connection now reads as "you're offline"
 * rather than "not syncing". From the client the two are the same failed socket, and separating them
 * would take a second probe against the app server. Taken deliberately, because the errors are not
 * symmetric: getting it wrong during an outage is wrong copy over data that still renders from the
 * local store, and getting it wrong at a crag is an app that spins forever with no explanation, on
 * the one day it was the reason for keeping the data at all.
 *
 * One module rather than a copy per component. Four surfaces hand-rolled the listener pair before
 * the offline work, and the convention above only holds if there is one place to keep it.
 */

/** How long one resume's events are treated as the same resume. They arrive together, not spread. */
const RESUME_COALESCE_MS = 500

/** Only runs while offline, where the network can come back with no event and no resume to notice. */
const RETRY_BACKOFF_MS = [5_000, 10_000, 20_000, 30_000]

// Undefined until the sync reports, which never happens on a route that opens no database. An initial
// `'connecting'` read as "consistent with a dead network" and latched the flag false there.
let currentConnectionState: ConnectionName | undefined
let online = $state(true)
let reachable = $state(true)
let reported: ConnectionName | undefined
let timer: null | ReturnType<typeof setTimeout> = null
// The document resumed and nothing has re-confirmed the connection since, so `currentConnectionState`
// may have been frozen mid-suspension and is not evidence about the network.
let unconfirmed = false
// An `offline` event arrived and no connection has been made since: the open socket may outlive the network.
let heardOffline = false
let probeGeneration = 0
let lastResumeAt = 0
let retryTimer: null | ReturnType<typeof setTimeout> = null
let retryStep = 0

if (browser) {
  online = navigator.onLine
  addEventListener('offline', () => {
    online = false
    heardOffline = true
  })
  // The browser saying the network is back is a reason to re-check, not proof: this is exactly the
  // event a captive portal fires when you associate with it.
  addEventListener('online', () => {
    online = true
    heardOffline = false
    void probeReachability()
  })
  // A tab returning to the foreground has missed whatever happened while it was away, including its
  // own connection dropping, and the sync may not report again to tell us.
  //
  // Both halves are needed. The probe re-asks the network. Clearing `reported` re-arms the hold:
  // `reportConnectionState` acts only on a *change* of state name, so a sync parked in `connecting`
  // reports nothing further, and the hold that was skipped while hidden would never start again.
  // Three events because no single one fires everywhere: an installed iOS web app was measured not
  // re-evaluating on resume with `visibilitychange` alone. Coalesced, so one resume costs one probe.
  const onResume = () => {
    // The clock, not a timer: a suspension freezes timers and would drop the resume after it.
    if (document.visibilityState !== 'visible' || Date.now() - lastResumeAt < RESUME_COALESCE_MS) {
      return
    }

    lastResumeAt = Date.now()

    reported = undefined
    unconfirmed = true

    // Skipped entirely when the sync has never reported: "no report yet" is not "unreachable".
    if (currentConnectionState != null) {
      applyConnectionState(currentConnectionState)
    }

    void probeReachability()
  }

  document.addEventListener('visibilitychange', onResume)
  addEventListener('pageshow', onResume)
  addEventListener('focus', onResume)
  void probeReachability()
}

/** Reactive. Reading this inside `$derived`/`$effect` subscribes to connectivity changes. */
export function isOnline(): boolean {
  return online && reachable
}

/** Feeds the sync connection in; `powersync/db/db.svelte.ts` reports each change. */
export function reportConnectionState(state: { name: ConnectionName }): void {
  currentConnectionState = state.name
  unconfirmed = false
  applyConnectionState(state.name)
}

/** Takes the last report back: it was no evidence about the network. With no state known, the probe alone decides. */
export function withdrawConnectionState(): void {
  currentConnectionState = undefined
  reported = undefined
  if (timer != null) {
    clearTimeout(timer)
    timer = null
  }
  void probeReachability()
}

/** The half a replay runs too. `unconfirmed` is what stops a frozen state writing the flags true. */
function applyConnectionState(name: ConnectionName): void {
  // Level-triggered, deliberately: `probeReachability` can set the flag false at any moment, so a
  // connection that never changes name again still has to be able to clear it.
  //
  // `online` too: `navigator.onLine` is read once at load and only moved by transition events, so a
  // false reading at startup (routine for an iOS web app, whose network attaches after the web view)
  // would otherwise stick forever. A live socket outranks it.
  if (name !== 'connected') {
    heardOffline = false
  }
  if (name === 'connected' && !unconfirmed && !heardOffline) {
    reachable = true
    online = true
    clearRetry()
  }

  // The hold below is edge-triggered: acting on a repeated report would restart the timer before it fires.
  if (name === reported) {
    return
  }

  reported = name

  if (timer != null) {
    clearTimeout(timer)
    timer = null
  }

  if (name === 'connected') {
    return
  }

  timer = setTimeout(() => {
    // A hidden tab has no screen to be wrong in front of, and `visibilitychange` above re-probes when it comes back.
    if (document.visibilityState !== 'visible') {
      return
    }

    // No retry armed: a succeeding probe may not clear this, so only the sync reporting in ever will.
    reachable = false
  }, RECONNECT_HOLD_MS)
}

/** Stop asking. Called on any answer, including one that leaves `reachable` false for the sync. */
function clearRetry(): void {
  if (retryTimer != null) {
    clearTimeout(retryTimer)
    retryTimer = null
  }

  retryStep = 0
}

/**
 * One request whose only job is to find out whether requests work.
 *
 * Answers in about a millisecond, because offline a `fetch` fails at the network layer rather than
 * timing out, and that speed is the entire point: it lands before the first paint, so an offline
 * start renders its offline state immediately instead of spending the ten-second hold pretending
 * to load.
 *
 * Goes to the app server, while `reachable` is about the sync server on another origin, so a 200
 * here is no evidence about the sync. It cannot rescue a false `navigator.onLine` either: Fetch
 * short-circuits a request whose client is offline, so the probe cannot succeed in that state.
 *
 * The query string is load-bearing. `_app/version.json` is in the precache manifest, so requesting
 * it plainly is answered by the service worker from Cache Storage with a cheerful 200 while the
 * network is dead: measured, not assumed. Workbox only ignores `utm_*` and `fbclid` when matching a
 * precached URL, so any other parameter misses the cache and goes to the network, which is what we
 * need to test.
 *
 * The status code is not read, and must not be: what is being tested is whether a request reaches a
 * server at all, so a 404 is as good an answer as a 200. It is a 404 in dev, where the file is a
 * build artefact that does not exist yet, and that is fine.
 */
async function probeReachability(): Promise<void> {
  // Every foreground fires one, so a request that outlived its moment must not answer for this one.
  const generation = ++probeGeneration

  try {
    await fetch(`${base}/_app/version.json?reachability=${Date.now()}`, {
      cache: 'no-store',
      signal: AbortSignal.timeout(RECONNECT_HOLD_MS),
    })

    if (generation !== probeGeneration) {
      return
    }

    unconfirmed = false
    // The network answered; if `reachable` stays false below, that is the sync and only it clears it.
    clearRetry()

    // The only undo for the denial below: a proven connection never re-reports, and a route with no
    // client never reports at all. Any other state is a sync problem, which stays offline on purpose.
    if (currentConnectionState == null || provenByConnection()) {
      reachable = true
    }
    // A request answered beside a connection that says it is live outranks a stale offline event. The sync does not
    // report the same connection again, so the missed `online` event would otherwise stand.
    if (provenByConnection()) {
      online = true
      heardOffline = false
    }
  } catch {
    if (generation !== probeGeneration) {
      return
    }

    scheduleRetry()

    // Narrower than the acquittal above on purpose. Only a LIVE socket outranks a failed request,
    // and only one heard from since the document woke: a frozen `connected` has not noticed it died.
    if (currentConnectionState !== 'connected' || unconfirmed) {
      reachable = false
    }
  }
}

function provenByConnection(): boolean {
  return currentConnectionState === 'connected'
}

/** Re-ask while unproven. Visible tabs only; a hidden one is re-probed by the resume handler. */
function scheduleRetry(): void {
  if (retryTimer != null || document.visibilityState !== 'visible') {
    return
  }

  retryTimer = setTimeout(
    () => {
      retryTimer = null

      // Again here, not only at schedule time: a tab hidden AFTER being denied would keep probing.
      if (document.visibilityState !== 'visible') {
        return
      }

      retryStep += 1
      void probeReachability()
    },
    RETRY_BACKOFF_MS[Math.min(retryStep, RETRY_BACKOFF_MS.length - 1)],
  )
}
