import type { Conflict, Sender } from '@grnyte/shared/queue/queue'

/** A write that was not saved. */
export type Unsaved = Exclude<Written<unknown>, { status: 'saved' }>

/**
 * Sends a mutator straight to the server, where the PWA sends it online only too. A key in `args`, such as a `uuid`,
 * is made once per form. The first native caller of a mutator records its build on it (root `AGENTS.md`).
 */
export type Write = <T = unknown>(name: string, args: unknown) => Promise<Written<T>>

/** How a write that is not queued ended. `refused` without a message: no answer came, or the server failed. */
export type Written<T> =
  | { conflicts?: Conflict[]; field?: string; message?: string; status: 'refused' }
  | { data: T; status: 'saved' }
  | { status: 'offline' }

/** As the PWA: a retry follows its error within seconds; later, the stored answer may be stale. */
const KEEP_MS = 60_000

type Answer = Awaited<ReturnType<Sender>>
type Unanswered = { at: number; id: string; key: string }

const keptId = (unanswered: Unanswered | undefined, key: string, at: number) =>
  unanswered?.key === key && at - unanswered.at < KEEP_MS ? unanswered.id : undefined

// A 401 too: the sender answers the first one when the send after the renewal got no answer.
const unheard = (answer: Answer): answer is undefined => answer == null || answer.status >= 500 || answer.status === 401

const tooOld = (answer: Answer) => {
  const error = answer?.json?.error
  return error?.code === 'app_update_required' ? error : undefined
}

const refusedBy = (json: NonNullable<Answer>['json']): Written<never> => {
  const { conflicts, field, message } = json ?? {}
  return { conflicts, field: field ?? undefined, message, status: 'refused' }
}

export function createDirect({
  caughtUp,
  dropped,
  now,
  offline,
  outdated,
  send,
  uuid,
}: {
  /** Settles once the device holds what the server committed, or after a limit. Never rejects. */
  caughtUp: () => Promise<void>
  /** Counts the times the app closed its own connections, which fails a write that is out. */
  dropped: () => number
  now: () => number
  offline: () => boolean
  /** A refusal said this build is too old. */
  outdated: (minVersion: string | undefined) => void
  send: Sender
  uuid: () => string
}): Write {
  /** The last write without an answer: made again as is, it keeps its id, so one that did commit applies once. */
  let unanswered: Unanswered | undefined
  /** Writes begun: one begun while another was out means the other is no longer the last word. */
  let begun = 0

  /** A write the app cut off itself goes once more, as the same write. */
  const sent = async (body: string) => {
    const before = dropped()
    const answer = await send(body)
    return answer == null && dropped() !== before ? send(body) : answer
  }

  return async <T>(name: string, args: unknown): Promise<Written<T>> => {
    if (offline()) return { status: 'offline' }
    const key = name + JSON.stringify(args)
    const id = keptId(unanswered, key, now()) ?? uuid()
    unanswered = undefined
    const turn = ++begun
    const answer = await sent(JSON.stringify({ args, id, name }))
    const old = tooOld(answer)
    if (old != null) {
      outdated(old.minVersion)
      return { status: 'refused' }
    }
    if (unheard(answer)) {
      if (turn === begun) unanswered = { at: now(), id, key }
      return { status: offline() ? 'offline' : 'refused' }
    }
    if (!answer.ok) return refusedBy(answer.json)
    await caughtUp()
    return { data: answer.json?.data as T, status: 'saved' }
  }
}
