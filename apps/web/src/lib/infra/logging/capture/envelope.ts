import { randomId } from '$lib/components/forms/core/randomId'
import { loggedMessage, MAX_CAUSE_DEPTH, MAX_ERROR_LENGTH, stringifyError } from './stringify'

/** The error ingest, as the DSN `https://<key>@<origin>/1` names it. The key is public: every build ships it. */
export const ERROR_INGEST = { key: 'grnyte', path: '/api/1/envelope/' } as const

export interface ErrorContext {
  release: string
  url: string
  userAgent: string
}

// shortcut: the newest frames only, a deep recursion has thousands; raise it if a stack ever ends too early.
const MAX_FRAMES = 50

/** The ingest stores this much of a frame's function. */
const MAX_FRAME_TEXT = 200

/** V8 prints `    at fn (url:1:2)` or `    at url:1:2`, the second with `async ` in front of an awaited call. */
const V8_FRAME = /^\s+at (?:(.+?) \()?(?:async )?(.+?):(\d+):(\d+)\)?$/

/** Any V8 frame, also one without a line and column. */
const V8_LINE = /^\s+at (.+)$/

/** JavaScriptCore and Gecko print `fn@url:1:2`. */
const OTHER_FRAME = /^(?:(.*?)@)?(.+?):(\d+):(\d+)$/

/** One Sentry envelope holding one error event, as the ingest and any Sentry-compatible tracker read it. */
export function errorEnvelope(error: unknown, scope: string | undefined, context: ErrorContext): string {
  const id = randomId().replaceAll('-', '')
  const event = {
    event_id: id,
    ...(error instanceof Error
      ? { exception: { values: exceptionValues(error) } }
      : { message: stringifyError(error).slice(0, MAX_ERROR_LENGTH) }),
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
      values.unshift({ type: 'NonError', value: stringifyError(error).slice(0, MAX_ERROR_LENGTH) })
      break
    }
    values.unshift({
      stacktrace: { frames: sentryFrames(error) },
      type: error.name,
      value: loggedMessage(error).slice(0, MAX_ERROR_LENGTH),
    })
    error = error.cause
  }
  return values
}

/** The stack as Sentry frames: oldest call first. */
function sentryFrames(error: Error) {
  // Without the message V8 opens a stack with: its lines are no frames, and hold what `loggedMessage` drops.
  const lines = (error.stack ?? '').replace(error.message, () => '').split('\n')
  // Decided per stack: a V8 stack opens with the message, which the looser pattern could take for a frame.
  const v8 = lines.some((line) => V8_LINE.test(line))
  return lines
    .flatMap((line): object[] => {
      const [, name, filename, lineno, colno] = (v8 ? V8_FRAME : OTHER_FRAME).exec(line) ?? []
      if (filename != null)
        return [{ colno: Number(colno), filename, function: name || undefined, lineno: Number(lineno) }]
      // Native and wasm frames have no line and column, and a wasm trap may have no other frames.
      const unplaced = v8 ? V8_LINE.exec(line)?.[1] : line.includes('@') ? line.trim() : undefined
      return unplaced == null ? [] : [{ function: unplaced.slice(0, MAX_FRAME_TEXT) }]
    })
    .slice(0, MAX_FRAMES)
    .reverse()
}
