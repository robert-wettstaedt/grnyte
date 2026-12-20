import { flushSync } from 'svelte'
import { expect, it, vi } from 'vitest'
import { serverWait } from './serverWait.svelte'

// Waits only when nothing queued names the row: here, nothing names a row asked for without its uuid.
vi.mock('$lib/ui/connectivity/engine', () => ({ awaitsServer: (_: string, __: number, uuid?: string) => uuid == null }))

const back = { href: '/blocks/-7' as never, label: 'View block' }

it('asks about the row by its uuid too, so a device row whose create is queued opens', () => {
  const states: unknown[] = []
  const stop = $effect.root(() => {
    states.push(
      serverWait(
        () => ({ pending: true, uuid: 'u' }),
        'blocks',
        () => -7,
      ),
    )
    states.push(
      serverWait(
        () => ({ pending: true }),
        'blocks',
        () => -7,
      ),
    )
  })
  flushSync()
  expect(states.map((wait) => (wait as ReturnType<typeof serverWait>).state(back)?.title)).toEqual([
    undefined,
    'Waiting for the server',
  ])
  stop()
})
