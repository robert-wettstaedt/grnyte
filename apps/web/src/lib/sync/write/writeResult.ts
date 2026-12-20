import type { Conflict } from '$lib/components/forms/seed/was'
import { isAuthoredMessage } from '$lib/components/forms/validation/issue'
import { formError } from '$lib/components/forms/validation/schemas'
import type { MutationResult } from '$lib/infra/remote/access/mutation'

// What both engines' `write` answer and throw. No Zero client here: the PowerSync build imports it.

export interface WriteOptions<T> {
  /** Sent at once even when the mutator could be queued: the caller needs the answer (media to attach). */
  direct?: boolean
  redirectTo?: ((data: T) => string) | string
}

/** What a refused write throws: Kit's `HttpError` shape, so `notifyError` and `withUndo` read it
 *  as they read a rejected remote command, plus the field the refusal concerns. */
export type WriteRejection = {
  body: { conflicts?: Conflict[]; field?: null | string; message: string }
  offline?: true
}

export const answered = <T>(data: T, opts: undefined | WriteOptions<T>): MutationResult<T> => ({
  data,
  redirectTo: typeof opts?.redirectTo === 'function' ? opts.redirectTo(data) : opts?.redirectTo,
})

/** Kept on the device: a fixed destination (a create's device-id page) holds before the answer; one built from
 *  the answer cannot. */
export const queued = <T>(opts: undefined | WriteOptions<T>, writeId: string): MutationResult<T> => ({
  queued: true,
  redirectTo: typeof opts?.redirectTo === 'string' ? opts.redirectTo : undefined,
  writeId,
})

/** A queued delete has no answer to undo from yet: `undo` names its row for the Undo toast instead. */
export const undoOfQueued = <T>(result: MutationResult<T>, undo: T): MutationResult<T> =>
  result.queued ? { ...result, data: undo } : result

/** Shows `message` only when we wrote it: anything else can be a TypeError's text, or Zero's. */
export const refusal = (message?: string, field?: null | string, conflicts?: Conflict[]): WriteRejection =>
  message != null && isAuthoredMessage(message)
    ? { body: conflicts == null ? { field, message } : { conflicts, field, message } }
    : { body: { field, message: formError('error_server_title') } }

/** What any write throws when it never reached the server. */
export const offlineRejection: WriteRejection = {
  body: { field: undefined, message: formError('error_offline_title') },
  offline: true,
}
