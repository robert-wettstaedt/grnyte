import type { PowerSyncDatabase } from '@powersync/node'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { m } from '../../paraglide/messages'
import { deviceDatabase } from '../../sync/deviceDatabase.harness'
import { confirm } from '../../ui/confirm/confirm'
import { toaster } from '../../ui/toast/toaster'
import { addAscent, ASCENT } from '../form/device/ascent.harness'
import { askDelete } from './askDelete'

// Both reach into React Native, which Node cannot load.
vi.mock('../../ui/confirm/confirm', () => ({ confirm: vi.fn() }))
vi.mock('../../ui/toast/toaster', async () => {
  const { createToaster } = await import('../../ui/toast/toast')
  return { toaster: createToaster() }
})

const mine = { account: 'account', ascent: { climber: 'Ada', uuid: ASCENT }, own: true, route: 'Karma' }

let db: PowerSyncDatabase
let remove: () => Promise<void>
let unsubscribe: () => void

beforeEach(async () => {
  ;({ db, remove } = await deviceDatabase())
  await addAscent(db)
  unsubscribe = toaster.subscribe(() => {})
  vi.mocked(confirm).mockReset().mockResolvedValue('action')
})

afterEach(async () => {
  for (const { id } of toaster.visible()) toaster.dismiss(id)
  unsubscribe()
  await remove()
})

const left = () => db.getAll('select id from ascents')
const question = () => vi.mocked(confirm).mock.calls[0][0]

it('deletes the ascent once confirmed, and says so', async () => {
  await askDelete(db, mine)

  expect(question()).toMatchObject({ action: 'Delete', destructive: true, title: 'Delete ascent' })
  expect(question().message).toMatch(/^Deleting your ascent of “Karma”/)
  expect(await left()).toEqual([])
  expect(toaster.visible()).toMatchObject([{ title: 'Ascent deleted', type: 'info' }])
})

it('deletes nothing and says nothing when cancelled', async () => {
  vi.mocked(confirm).mockResolvedValue(undefined)
  await askDelete(db, mine)

  expect(await left()).toEqual([{ id: ASCENT }])
  expect(toaster.visible()).toEqual([])
})

it('names the climber of an ascent that is not the reader’s own', async () => {
  await askDelete(db, { ...mine, own: false })

  expect(question().message).toMatch(/^Deleting Ada’s ascent of “Karma”/)
})

it('has words for a climber and a route without a name', async () => {
  await askDelete(db, { ...mine, ascent: { climber: undefined, uuid: ASCENT }, own: false, route: '' })

  expect(question().message).toContain(m.profile_unknown())
  expect(question().message).toContain(m.common_unnamed())
})

it('says that something went wrong when the device cannot delete it', async () => {
  const logged = vi.spyOn(console, 'error').mockImplementation(() => {})
  vi.spyOn(db, 'getOptional').mockRejectedValueOnce(new Error('disk full'))
  await askDelete(db, mine)

  expect(await left()).toEqual([{ id: ASCENT }])
  expect(toaster.visible()).toMatchObject([{ title: m.error_generic_title(), type: 'error' }])
  expect(logged).toHaveBeenCalled()
  logged.mockRestore()
})
