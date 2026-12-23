import { pinnedTx } from '$lib/infra/db/connection/pinned.server'
import { clientErrorLogs } from '$lib/infra/db/schema/schema'
import { ERROR_INGEST } from './capture/envelope'
import { MAX_ERROR_LENGTH, scoped } from './capture/stringify'
import { CRAWLER_AGENT } from './errors.server'
import { foldedNote, noteFailure } from './repeats.server'

/** Sentry's own limit for an event, counted after decompression. */
export const MAX_ENVELOPE_BYTES = 1_000_000

const NEWLINE = 10

/** An address in a crash's message: hex, or the decimal a mach exception puts after `Subcode`. */
const ADDRESS = /0x[0-9a-f]+|(?<=Subcode )\d+/gi

type Json = Record<string, unknown>

const record = (value: unknown): Json => (value !== null && typeof value === 'object' ? (value as Json) : {})
// Postgres refuses a NUL and a lone surrogate, which JSON allows; the cut can itself split a pair.
const text = (value: unknown, max = 200) =>
  typeof value === 'string' && value !== '' ? value.replaceAll('\0', '').slice(0, max).toWellFormed() : undefined
const number = (value: unknown) => (typeof value === 'number' ? value : undefined)

const field = (value: unknown, max?: number) => text(value, max) ?? null

/** Named fields only: a device's `name` is often its owner's. */
function describeBuild(event: Json, userAgent: null | string) {
  const contexts = record(event.contexts)
  const device = record(contexts.device)
  const os = record(contexts.os)
  const tags = record(event.tags)
  return {
    device: { family: field(device.family), model: field(device.model) },
    online: field(tags.online, 5),
    os: { name: field(os.name), version: field(os.version) },
    platform: field(event.platform),
    release: field(event.release),
    userAgent: field(userAgent, 300),
    worker: field(tags.worker, 20),
  }
}

/** The event in the text shape `stringifyError` writes: name, message, frames newest first, then each cause. */
function describeEvent(event: Json): string {
  const list = Array.isArray(event.exception) ? event.exception : record(event.exception).values
  // Sentry lists the cause first and the thrown error last, and frames oldest first.
  const values = (Array.isArray(list) ? list : []).map(record).reverse()
  if (values.length === 0) {
    const entry = record(event.logentry ?? event.message)
    return text(event.message, MAX_ERROR_LENGTH) ?? text(entry.formatted ?? entry.message, MAX_ERROR_LENGTH) ?? ''
  }
  return values
    .map((value, index) => {
      const frames = record(value.stacktrace).frames
      return [
        `${index === 0 ? '' : 'Caused by: '}${text(value.type) ?? 'Error'}`,
        // An address in a crash's message differs per run, and would split one crash into many.
        text(value.value, MAX_ERROR_LENGTH)?.replace(ADDRESS, '?'),
        ...(Array.isArray(frames) ? frames.map(record).reverse().map(frameLine) : []),
      ]
        .filter((part) => part != null)
        .join('\n')
    })
    .join('\n')
}

/** The payload of the `event` item, of which the format allows one. Every other item is stepped over unread, as is the envelope header. */
function eventPayload(bytes: Uint8Array): Json | null {
  const decoder = new TextDecoder()
  let at = 0
  const line = () => {
    const end = bytes.indexOf(NEWLINE, at)
    const stop = end === -1 ? bytes.length : end
    const out = bytes.subarray(at, stop)
    at = stop + 1
    return out
  }
  line()
  while (at < bytes.length) {
    const head = line()
    if (head.length === 0) continue
    const header = record(JSON.parse(decoder.decode(head)))
    const length = number(header.length)
    // A negative length would step the cursor back onto the same header, for ever.
    if (length != null && !(Number.isInteger(length) && length >= 0)) throw new Error('bad item length')
    // A binary payload may hold newlines, so a declared length wins.
    const payload = length == null ? line() : bytes.subarray(at, at + length)
    if (length != null) at += length + 1
    if (header.type === 'event') return record(JSON.parse(decoder.decode(payload)))
  }
  return null
}

/** A frame in the `    at fn (file:line:col)` shape `withoutFrames` reads. */
function frameLine(frame: Json): string {
  // The file name only: an installed app's path holds a folder named per install.
  const where = text(frame.filename) ?? text(frame.module) ?? text(frame.package)?.split('/').pop() ?? '?'
  const line = number(frame.lineno)
  const column = number(frame.colno)
  const at = [where, line, line == null ? undefined : column].filter((part) => part != null).join(':')
  return `    at ${text(frame.function) ?? imageOffset(frame) ?? '?'} (${at})`
}

/** A native frame's place in its image, which is the same on every run of a build; the address itself is not. */
function imageOffset(frame: Json): string | undefined {
  const [address, image] = [text(frame.instruction_addr), text(frame.image_addr)]
  if (address == null || image == null || !/^0x[0-9a-f]+$/i.test(address) || !/^0x[0-9a-f]+$/i.test(image))
    return undefined
  return `+0x${(BigInt(address) - BigInt(image)).toString(16)}`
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
 * Stores the error event of a Sentry envelope as a `client_error_logs` row and answers with a status.
 * `userId` is the caller's web session, or nothing: the report's own contents never name an account.
 */
export async function ingestEnvelope(request: Request, userId: null | number): Promise<number> {
  if (sentKey(request) !== ERROR_INGEST.key) return 403

  let event: Json | null
  try {
    const bytes = await readCapped(request)
    if (bytes == null) return 413
    event = eventPayload(bytes)
  } catch {
    return 400
  }

  const userAgent = request.headers.get('user-agent')
  if (event == null || CRAWLER_AGENT.test(userAgent ?? '')) return 200
  const message = describeEvent(event)
  if (message === '') return 200
  const scope = text(record(event.tags).scope, 50)
  const described = scoped(scope, message)
  const pathname = pathnameOf(event)
  // The whole text, frames too: one message thrown from two places is two failures, and a crash loop repeats its stack.
  const { folded, log } = noteFailure(`ingest|${userId}|${pathname}|${described}`)
  if (!log) return 200

  await pinnedTx((tx) =>
    tx.insert(clientErrorLogs).values({
      createdBy: userId,
      error: `${described.slice(0, MAX_ERROR_LENGTH - 100)}${foldedNote(folded)}`,
      navigator: describeBuild(event, userAgent),
      pathname,
    }),
  )
  return 200
}
