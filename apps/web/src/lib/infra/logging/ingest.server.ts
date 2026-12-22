import { pinnedTx } from '$lib/infra/db/connection/pinned.server'
import { clientErrorLogs } from '$lib/infra/db/schema/schema'
import { MAX_ERROR_LENGTH, withoutFrames } from './capture/stringify'
import { ERROR_INGEST } from './dto'
import { CRAWLER_AGENT } from './errors.server'
import { foldedNote, noteFailure } from './repeats.server'

/** Sentry's own limit for an event, counted after decompression. */
export const MAX_ENVELOPE_BYTES = 1_000_000

// shortcut: an SDK sends one event per envelope; raise it if a real client batches more.
const MAX_EVENTS = 10

const NEWLINE = 10

type Json = Record<string, unknown>

const record = (value: unknown): Json => (value !== null && typeof value === 'object' ? (value as Json) : {})
const text = (value: unknown, max = 200) =>
  typeof value === 'string' && value !== '' ? value.slice(0, max) : undefined
const number = (value: unknown) => (typeof value === 'number' ? value : undefined)

/** Named fields only: a device's `name` is often its owner's. */
function describeBuild(event: Json) {
  const contexts = record(event.contexts)
  const device = record(contexts.device)
  const os = record(contexts.os)
  return {
    device: { family: text(device.family), model: text(device.model) },
    os: { name: text(os.name), version: text(os.version) },
    platform: text(event.platform),
    release: text(event.release),
  }
}

/** The event in the text shape `stringifyError` writes: name, message, frames newest first, then each cause. */
function describeEvent(event: Json): string {
  const exception = record(event.exception)
  // Sentry lists the cause first and the thrown error last, and frames oldest first.
  const values = (
    Array.isArray(event.exception) ? event.exception : Array.isArray(exception.values) ? exception.values : []
  )
    .map(record)
    .reverse()
  if (values.length === 0) {
    const entry = record(event.logentry ?? event.message)
    return text(event.message, MAX_ERROR_LENGTH) ?? text(entry.formatted ?? entry.message, MAX_ERROR_LENGTH) ?? ''
  }
  return values
    .map((value, index) => {
      const frames = record(value.stacktrace).frames
      return [
        `${index === 0 ? '' : 'Caused by: '}${text(value.type) ?? 'Error'}`,
        text(value.value, MAX_ERROR_LENGTH),
        ...(Array.isArray(frames) ? frames.map(record).reverse().map(frameLine) : []),
      ]
        .filter((part) => part != null)
        .join('\n')
    })
    .join('\n')
}

/** The payloads of the `event` items. Every other item is stepped over unread, as is the envelope header. */
function eventPayloads(bytes: Uint8Array): Json[] {
  const decoder = new TextDecoder()
  const events: Json[] = []
  let at = 0
  const line = () => {
    const end = bytes.indexOf(NEWLINE, at)
    const stop = end === -1 ? bytes.length : end
    const out = bytes.subarray(at, stop)
    at = stop + 1
    return out
  }
  line()
  while (at < bytes.length && events.length < MAX_EVENTS) {
    const head = line()
    if (head.length === 0) continue
    const header = record(JSON.parse(decoder.decode(head)))
    const length = number(header.length)
    // A binary payload may hold newlines, so a declared length wins.
    const payload = length == null ? line() : bytes.subarray(at, at + length)
    if (length != null) at += length + 1
    if (header.type === 'event') events.push(record(JSON.parse(decoder.decode(payload))))
  }
  return events
}

/** A frame in the `    at fn (file:line:col)` shape `withoutFrames` reads. Memory addresses stay out: they differ per run. */
function frameLine(frame: Json): string {
  const where = text(frame.filename) ?? text(frame.module) ?? text(frame.package) ?? '?'
  const line = number(frame.lineno)
  const column = number(frame.colno)
  return `    at ${text(frame.function) ?? '?'} (${where}${line == null ? '' : `:${line}`}${line == null || column == null ? '' : `:${column}`})`
}

function pathnameOf(event: Json): null | string {
  const url = text(record(event.request).url, 2048)
  return url != null && URL.canParse(url) ? new URL(url).pathname : null
}

/** The body, decompressed, or `null` once it passes the cap: counted as it streams, so a gzip bomb never unpacks whole. */
async function readCapped(request: Request): Promise<null | Uint8Array> {
  const gzip = request.headers.get('content-encoding') === 'gzip'
  const stream = gzip ? request.body?.pipeThrough(new DecompressionStream('gzip')) : request.body
  const chunks: Uint8Array[] = []
  let size = 0
  for await (const chunk of stream ?? []) {
    size += chunk.byteLength
    if (size > MAX_ENVELOPE_BYTES) return null
    chunks.push(chunk)
  }
  return Buffer.concat(chunks)
}

const sentKey = (request: Request) =>
  new URL(request.url).searchParams.get('sentry_key') ??
  /sentry_key=([^,\s]+)/.exec(request.headers.get('x-sentry-auth') ?? '')?.[1]

/**
 * Stores the error events of a Sentry envelope as `client_error_logs` rows and answers with a status.
 * `userId` is the caller's web session, or nothing: the report's own contents never name an account.
 */
export async function ingestEnvelope(request: Request, userId: null | number): Promise<number> {
  if (sentKey(request) !== ERROR_INGEST.key) return 403

  let events: Json[]
  try {
    const bytes = await readCapped(request)
    if (bytes == null) return 413
    events = eventPayloads(bytes)
  } catch {
    return 400
  }

  if (CRAWLER_AGENT.test(request.headers.get('user-agent') ?? '')) return 200

  for (const event of events) {
    const described = describeEvent(event)
    if (described === '') continue
    // Addresses in a native crash's message differ per run, and would keep a crash loop from folding.
    const kind = withoutFrames(described)
      .slice(0, 400)
      .replace(/0x[0-9a-f]+/gi, '0x')
    const { folded, log } = noteFailure(`ingest|${userId}|${kind}`)
    if (!log) continue
    await pinnedTx((tx) =>
      tx.insert(clientErrorLogs).values({
        createdBy: userId,
        error: `${described.slice(0, MAX_ERROR_LENGTH - 100)}${foldedNote(folded)}`,
        // Through JSON, which drops the fields the event did not have.
        navigator: JSON.parse(JSON.stringify(describeBuild(event))),
        pathname: pathnameOf(event),
      }),
    )
  }
  return 200
}
