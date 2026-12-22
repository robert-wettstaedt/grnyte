import { exit } from '$lib/ui/navigation/navigation.svelte'

/**
 * The envelope a write resolves to, from an `authedCommand` or from `write()`, for
 * {@link runCommand}. A handler answers `data` only; `redirectTo` is set by the client's `writes.ts`.
 */
export interface MutationResult<T = void> {
  /** Payload handed back to the caller: e.g. an undo snapshot, or a command's result. */
  data?: T
  /** Kept on the device to be sent once online; no answer yet. */
  queued?: true
  /** Where the client navigates once the command succeeds. */
  redirectTo?: string
  /** A queued write's id, which its answer is kept under. */
  writeId?: string
}

/**
 * Invoke a command, apply its {@link MutationResult} envelope (navigate on `redirectTo`),
 * and return its `data` for the caller to act on (e.g. `withUndo` for an undo toast).
 */
export async function runCommand<T>(pending: Promise<MutationResult<T> | void>): Promise<T | undefined> {
  const result = await pending

  if (result?.redirectTo != null) {
    // `exit`, not a goto: a command that takes the reader off a screen (a delete, most often) must
    // not leave that screen behind for the back button to return to.
    await exit(result.redirectTo)
  }

  return result?.data
}
