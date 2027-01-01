// @vitest-environment jsdom
import { queuedIntents } from '@grnyte/shared/queue/queue'
import type { PowerSyncDatabase } from '@powersync/node'
import { act, createElement, type ComponentType } from 'react'
// @ts-expect-error -- its types are not installed, and only the tests of hooks need it
import { createRoot } from 'react-dom/client'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { AreaSteps } from '../../../areas/form/AreaSteps'
import { useAscentForm } from '../../../ascents/form/AscentContext'
import { AscentEditSteps } from '../../../ascents/form/AscentEditSteps'
import { AscentSteps } from '../../../ascents/form/AscentSteps'
import { addAscent } from '../../../ascents/form/device/ascent.harness'
import { BlockMove } from '../../../blocks/form/BlockMove'
import { BlockSteps } from '../../../blocks/form/BlockSteps'
import { addKarma } from '../../../route/form/device/karma.harness'
import { useRouteForm } from '../../../route/form/RouteContext'
import { RouteSteps } from '../../../route/form/RouteSteps'
import { deviceDatabase } from '../../../sync/deviceDatabase.harness'
import { useEdit } from '../EditContext'

interface Shown {
  state: string
  submit?: () => Promise<void>
  values?: unknown
}

const app = vi.hoisted(() => ({ db: {}, page: (): unknown => null, syncedAt: undefined as Date | undefined }))
vi.mock('expo-router', () => ({
  Stack: Object.assign(() => createElement(app.page as ComponentType), { Screen: () => null }),
  useLocalSearchParams: () => ({ id: '7' }),
}))
vi.mock('expo-crypto', () => ({ randomUUID: () => '0e6f2c3d-7e8a-4b9c-8d1e-2f3a4b5c6d79' }))
vi.mock('react-native', () => ({ Keyboard: { addListener: () => ({ remove: () => undefined }) }, Platform: {} }))
vi.mock('@powersync/react', () => ({
  usePowerSync: () => app.db,
  useQuery: () => ({ data: [] }),
  useStatus: () => ({ connected: true, forStream: () => ({ subscription: { lastSyncedAt: app.syncedAt } }) }),
}))
vi.mock('../../../sync/collections', () => ({ useSignedIn: () => ({ account: 'account' }) }))
vi.mock('../../../account/useReader', () => ({
  useReader: () => ({ access: [{ permissions: ['region.edit'], regionFk: 1 }], id: 4, ready: true }),
}))
vi.mock('../../../ui/toast/toaster', () => ({ toaster: { create: () => undefined } }))
vi.mock('../../../ui/confirm/confirm', () => ({}))
vi.mock('../../../feedback/haptics', () => ({ saveFailed: () => undefined }))
vi.mock('../../../map/sheet/useMapSheet', () => ({ useMapSheet: () => ({ lists: {} }) }))
vi.mock('../../useLeaveGuard', () => ({ useLeaveGuard: () => ({ cancel: () => undefined, finish: () => undefined }) }))
vi.mock('../../useFormCheck', () => ({ useFormCheck: () => undefined }))
vi.mock('../../row/EditNotice', () => ({
  EditNotice: ({ state }: Shown) => {
    shown = { state }
    return null
  },
}))
vi.mock('../../../blocks/form/location/LocationMap', () => ({
  LocationMap: ({ at }: { at: unknown }) => {
    shown = { state: 'ready', values: at }
    return null
  },
}))

let shown: Shown
let remove: () => Promise<void>
let root: { render: (element: unknown) => void; unmount: () => void }

beforeEach(async () => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true)
  const device = await deviceDatabase()
  app.db = device.db
  app.syncedAt = undefined
  remove = device.remove
  root = createRoot(document.createElement('div'))
})
afterEach(async () => {
  act(() => root.unmount())
  vi.unstubAllGlobals()
  await remove()
})

const show = (form: ComponentType) => act(async () => root.render(createElement(form, { key: 'form' })))

const insert = (sql: string) => (db: PowerSyncDatabase) => db.execute(sql)
const addBlock = async (db: PowerSyncDatabase) => {
  await db.execute(`insert into blocks (id, nid, name, area_fk, region_fk, geolocation_fk, "order")
    values (uuid(), 7, 'The Arch', 3, 1, 4, 0)`)
  await db.execute('insert into geolocations (id, nid, lat, long, block_fk, region_fk) values (uuid(), 4, 50, 8, 7, 1)')
}
const ascent = async (db: PowerSyncDatabase) => {
  await addAscent(db)
  await db.execute('update ascents set nid = 7')
}
const spot = { estimated: false, lat: 50, long: 8 }

it.each<[string, ComponentType, () => Shown, (db: PowerSyncDatabase) => Promise<unknown>, unknown]>([
  [
    'area',
    AreaSteps,
    useEdit,
    insert(`insert into areas (id, nid, name, region_fk, type) values (uuid(), 7, 'North', 1, 'sector')`),
    { description: '', name: 'North' },
  ],
  ['block', BlockSteps, useEdit, addBlock, { description: '', name: 'The Arch', pin: spot }],
  ['route', RouteSteps, useRouteForm, addKarma, { gradeFk: 11, name: 'Karma', tags: ['SD', 'high'] }],
  ['ascent', AscentEditSteps, useAscentForm, ascent, { notes: 'Left heel', type: 'redpoint' }],
  ['new ascent', AscentSteps, useAscentForm, addKarma, { notes: '', type: undefined }],
  ['place of a block', BlockMove, () => shown, addBlock, spot],
])('has no values for the %s before its row is there, and saves nothing', async (_, form, useForm, arrive, values) => {
  const db = app.db as PowerSyncDatabase
  app.page = function Page() {
    shown = useForm()
    return null
  }
  await show(form)
  expect(shown).toMatchObject({ state: 'waiting' })
  expect(shown.values).toBeUndefined()
  await act(async () => void (await shown.submit?.()))
  expect(await queuedIntents(db)).toEqual([])

  await arrive(db)
  app.syncedAt = new Date()
  await vi.waitFor(async () => {
    await show(form)
    expect(shown.state).toBe('ready')
  })
  expect(shown.values).toMatchObject(values as object)
})
