/** postgres.js looks up custom array types on its own; a pooler failing that lookup must fail the query, not the process. */
import 'dotenv/config'
import { once } from 'node:events'
import net from 'node:net'
import postgres from 'postgres'
import { describe, expect, it } from 'vitest'

const url = process.env.DATABASE_URL

type Answer = 'error, then close' | 'error, then ready' | 'reset'

/** The ErrorResponse Supavisor sent in production when no backend freed up in time. */
function checkoutTimeout(): Buffer {
  const field = (code: string, text: string) => Buffer.from(`${code}${text}\0`)
  const message = '(ECHECKOUTTIMEOUT) unable to check out connection from the pool after 15000ms in Transaction mode'
  const body = Buffer.concat([
    field('S', 'ERROR'),
    field('V', 'ERROR'),
    field('C', 'XX000'),
    field('M', message),
    Buffer.from([0]),
  ])
  const head = Buffer.alloc(5)
  head.write('E', 0)
  head.writeInt32BE(body.length + 4, 1)
  return Buffer.concat([head, body])
}

/** ReadyForQuery, idle: the pooler keeps the client connection after refusing. */
const READY = Buffer.from([0x5a, 0, 0, 0, 5, 0x49])

/** Forwards to the database, and answers the client's type catalogue lookup the way `answer` says a pooler does. */
async function refuseTypeLookup(target: URL, answer: Answer): Promise<{ close: () => void; url: string }> {
  const proxy = net.createServer((client) => {
    const server = net.connect(Number(target.port || 5432), target.hostname)
    const drop = () => (client.destroy(), server.destroy())
    client.on('data', (chunk: Buffer) => {
      if (!chunk.includes('pg_catalog.pg_type')) return server.write(chunk)
      // A reset, not a clean close: a clean close only makes 3.4.9 reconnect and leaves its lookup pending.
      if (answer === 'reset') return (client.resetAndDestroy(), server.destroy())
      client.write(checkoutTimeout())
      if (answer === 'error, then close') setTimeout(drop, 10)
      else client.write(READY)
    })
    server.on('data', (chunk) => client.write(chunk))
    client.on('error', drop).on('close', drop)
    server.on('error', drop).on('close', drop)
  })
  proxy.listen(0, '127.0.0.1')
  await once(proxy, 'listening')
  const proxied = new URL(target)
  proxied.hostname = '127.0.0.1'
  proxied.port = String((proxy.address() as net.AddressInfo).port)
  return { close: () => proxy.close(), url: proxied.href }
}

describe.skipIf(!url)('postgres.js type lookup', () => {
  it.each<[Answer, string]>([
    ['reset', 'rejected'],
    ['error, then close', 'rejected'],
    ['error, then ready', 'resolved'],
  ])(
    'settles the query as %s answers the lookup, and leaves no unhandled rejection',
    async (answer, expected) => {
      const proxy = await refuseTypeLookup(new URL(url!), answer)
      const unhandled: unknown[] = []
      const note = (reason: unknown) => unhandled.push(reason)
      process.on('unhandledRejection', note)
      const sql = postgres(proxy.url, { connect_timeout: 2, max: 1, prepare: false })
      try {
        const outcome = await Promise.race([
          sql`select ${['region_user']}::app_role[] as roles`.then(
            () => 'resolved',
            () => 'rejected',
          ),
          new Promise((resolve) => setTimeout(resolve, 8000, 'pending')),
        ])
        await new Promise((resolve) => setTimeout(resolve, 300))
        expect(outcome).toBe(expected)
        expect(unhandled).toEqual([])
      } finally {
        process.off('unhandledRejection', note)
        await sql.end({ timeout: 0 })
        proxy.close()
      }
    },
    15_000,
  )
})
