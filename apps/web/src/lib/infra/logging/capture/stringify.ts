/** The cap every writer of `clientErrorLogs.error` slices to. Ours, not the column's: `text` is
 *  unbounded, so without it one runaway stack or HTML error page fills the table. */
export const MAX_ERROR_LENGTH = 10_000

/** Deep enough for drizzle's wrapper plus the driver error under it; bounded because a `cause`
 *  chain can be cyclic. */
export const MAX_CAUSE_DEPTH = 4

/** How much of a failed statement is kept: enough to tell queries apart, not the 60 KB a ZQL read compiles to. */
const QUERY_HEAD = 200

/** A stack frame line, as V8 and JavaScriptCore print one. */
const FRAME = /^\s+at /

/** Drizzle's "Failed query: <sql>\nparams: <values>" message. */
const FAILED_QUERY = /^Failed query: ([\s\S]*?)(?:\nparams: [\s\S]*)?$/

/** Flattens anything throwable into a loggable string, keeping the stack when there is one. */
export function stringifyError(error: unknown, depth = 0): string {
  if (error instanceof Error) return describeError(error, depth)

  // Never serialised. A thrown object can carry a request body, an entity mid-edit or a route's
  // coordinates, and an error log is not where any of that belongs; its shape identifies the throw
  // site well enough. Objects only: a thrown primitive is kept whole below, because its content IS
  // its identity and redacting it would leave nothing to diagnose.
  if (error !== null && typeof error === 'object') {
    const keys = Object.keys(error)
    return `${error.constructor?.name ?? 'Object'} thrown${keys.length === 0 ? '' : ` with keys: ${keys.join(', ')}`}`
  }

  return `${typeof error} thrown: ${String(error)}`
}

/** `text` opened with `[scope]`, the shape a server failure is stored in. */
export const scoped = (scope: string | undefined, text: string): string => (scope == null ? text : `[${scope}] ${text}`)

/** An error's message as logged: its driver code first, a failed statement without its parameters. */
export function loggedMessage(error: Error): string {
  const code = 'code' in error && (typeof error.code === 'string' || typeof error.code === 'number') ? error.code : ''
  return `${code === '' ? '' : `code: ${code}\n`}${shortQuery(error.message) ?? error.message}`
}

function describeError(error: Error, depth: number): string {
  // Without the cause a drizzle `DrizzleQueryError` logs only "Failed query: <sql>", and the
  // driver error naming the actual failure (SQLSTATE, CONNECTION_CLOSED, CONNECT_TIMEOUT) is lost.
  const cause =
    error.cause != null && depth < MAX_CAUSE_DEPTH ? `Caused by: ${stringifyError(error.cause, depth + 1)}` : ''
  // The stack repeats the message, so a shortened one keeps only the frames.
  const stack = shortQuery(error.message) == null ? error.stack : framesOf(error.stack)

  return [error.name, loggedMessage(error), stack, cause].filter(Boolean).join('\n')
}

/** A failed statement as its head and root table. The parameters go: they can carry user data. */
function shortQuery(message: string): string | undefined {
  const match = FAILED_QUERY.exec(message)
  if (match == null) return undefined
  const text = match[1].replace(/\s+/g, ' ').trim()
  // A ZQL read names its root table as `"<table>" AS "<table>_0"`, far past the head.
  const root = /FROM "(\w+)" AS "\1_0"/.exec(text)?.[1]
  const head = text.length > QUERY_HEAD ? `${text.slice(0, QUERY_HEAD)}…` : text
  return `Failed query: ${head}${root == null ? '' : ` [root: ${root}]`}`
}

const framesOf = (stack: string | undefined) =>
  stack
    ?.split('\n')
    .filter((line) => FRAME.test(line))
    .join('\n')

/** A logged error without its stack frames: what stays the same each time the same failure repeats. */
export const withoutFrames = (text: string) =>
  text
    .split('\n')
    .filter((line) => !FRAME.test(line))
    .join('\n')
