import { errorCode, MAX_CAUSE_DEPTH, MAX_ERROR_LENGTH, stringifyError } from './stringify'

/** Where and for which build an error happened. */
export interface ErrorContext {
  release: string
  url: string
  userAgent: string
}

// shortcut: the newest frames only, a deep recursion has thousands; raise it if a stack ever ends too early.
const MAX_FRAMES = 50

/** V8 prints `    at fn (url:1:2)` or `    at url:1:2`. */
const V8_FRAME = /^\s+at (?:(.+?) \()?(.+?):(\d+):(\d+)\)?$/

/** JavaScriptCore and Gecko print `fn@url:1:2`. */
const OTHER_FRAME = /^(?:(.*?)@)?(.+?):(\d+):(\d+)$/

/** One Sentry envelope holding one error event, as the ingest and any Sentry-compatible tracker read it. */
export function errorEnvelope(error: unknown, scope: string | undefined, context: ErrorContext): string {
  const id = crypto.randomUUID().replaceAll('-', '')
  const event = {
    event_id: id,
    // A thrown non-error has no stack to parse: its description is the whole report.
    ...(error instanceof Error
      ? { exception: { values: exceptionValues(error) } }
      : { message: stringifyError(error) }),
    platform: 'javascript',
    release: context.release,
    request: { headers: { 'User-Agent': context.userAgent }, url: context.url },
    tags: scope == null ? undefined : { scope },
    timestamp: Date.now() / 1000,
  }
  return [{ event_id: id, sent_at: new Date().toISOString() }, { type: 'event' }, event]
    .map((part) => JSON.stringify(part))
    .join('\n')
}

/** The error and its causes as Sentry lists them: the first cause first, the thrown error last. */
function exceptionValues(thrown: Error) {
  const values: object[] = []
  let error: unknown = thrown
  for (let depth = 0; error != null && depth <= MAX_CAUSE_DEPTH; depth++) {
    if (!(error instanceof Error)) {
      values.unshift({ type: 'NonError', value: stringifyError(error) })
      break
    }
    const code = errorCode(error)
    values.unshift({
      stacktrace: { frames: framesOf(error.stack) },
      type: error.name,
      value: `${code === '' ? '' : `code: ${code}\n`}${error.message}`.slice(0, MAX_ERROR_LENGTH),
    })
    error = error.cause
  }
  return values
}

/** The stack as Sentry frames: oldest call first. */
function framesOf(stack: string | undefined) {
  const lines = (stack ?? '').split('\n')
  // Decided per stack: a V8 stack opens with the message, which the looser pattern could take for a frame.
  const pattern = lines.some((line) => V8_FRAME.test(line)) ? V8_FRAME : OTHER_FRAME
  return lines
    .flatMap((line) => {
      const [, name, filename, lineno, colno] = pattern.exec(line) ?? []
      return filename == null
        ? []
        : [{ colno: Number(colno), filename, function: name || undefined, lineno: Number(lineno) }]
    })
    .slice(0, MAX_FRAMES)
    .reverse()
}
