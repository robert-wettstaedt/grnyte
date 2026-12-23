/** The device under a rendered forecast: what it holds, whether it is online, and what it sends. Import it before the
 *  component: it replaces the modules that the component reads the device through. */
import { fakeTables, openDatabase } from '$lib/sync/powersync/live/tables.fixture'
import { vi } from 'vitest'

/** The device's clock: a fixed one, or rows for "today" would name another day at the crag around midnight. */
export const NOW = '2026-12-21T09:30:00Z'

const fresh = () => ({ confirmed: true, forecast: true, now: Date.parse(NOW), online: true, synced: true })
export const device = $state(fresh())

/** Replaced for each test. `answer` settles every refresh sent, `sent` lists them. */
export const wire = {
  answer: Promise.withResolvers<void>(),
  sent: [] as { args: unknown; name: string }[],
  tables: undefined as unknown as ReturnType<typeof fakeTables>,
}

export function resetDevice() {
  Object.assign(device, fresh())
  Object.assign(wire, { answer: Promise.withResolvers<void>(), sent: [], tables: fakeTables() })
}

vi.mock('$lib/ui/device/now.svelte', () => ({ now: () => device.now }))
vi.mock('$lib/ui/connectivity/online.svelte', async (original) => ({
  ...(await original<object>()),
  isOnline: () => device.online,
}))
vi.mock('$lib/ui/context/global.svelte', () => ({
  getGlobalState: () => ({
    user: { id: 1 },
    get userRegions() {
      return [{ permissions: [], regionFk: 1, settings: { forecast: device.forecast }, synced: device.synced }]
    },
  }),
}))
vi.mock('$lib/sync/powersync/db/db.svelte', async (original) => ({
  ...(await original<object>()),
  ...openDatabase(() => device.confirmed),
}))
vi.mock('$lib/sync/powersync/live/collections', () => ({ collections: () => wire.tables.collections }))
vi.mock('$lib/sync/write/write', () => ({
  write: ({ args, mutator }: { args: unknown; mutator: { mutatorName: string } }) => {
    wire.sent.push({ args, name: mutator.mutatorName })
    return wire.answer.promise
  },
}))
