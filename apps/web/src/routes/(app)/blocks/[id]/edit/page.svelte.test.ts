import '$lib/components/forms/core/screen.fixture'
import { at } from '$lib/components/forms/core/page.fixture.svelte'
import { settle } from '$lib/components/forms/core/screen.fixture'
import { formError } from '$lib/components/forms/validation/schemas'
import { refusal } from '$lib/sync/write/writeResult'
import { exit } from '$lib/ui/navigation/navigation.svelte'
import { setBlockGeolocationSchema } from '@grnyte/shared/entities/guidebook/block/schema'
import { fireEvent, render, screen } from '@testing-library/svelte'
import { expect, it, vi } from 'vitest'
import BlockEditor from '../BlockEditor.svelte'
import Page from './+page.svelte'

const updateBlock = vi.hoisted(() => vi.fn(async (..._: unknown[]) => ({})))
const setBlockGeolocation = vi.hoisted(() => vi.fn(async (..._: unknown[]): Promise<object> => ({})))
/** The device's copy of the block's pin. */
const device = vi.hoisted(() => ({
  areaId: 2,
  geolocation: { estimated: false, lat: 49.1, long: 11.5 } as null | { estimated: boolean; lat: number; long: number },
  id: 3,
  pending: false,
  uuid: 'b0000000-0000-4000-8000-000000000003',
}))
const engine = vi.hoisted(() => ({ dismissRefusal: vi.fn(), refusals: vi.fn((): unknown[] => []) }))

vi.mock('$app/state', () => ({
  page: { data: {}, params: { id: '3' }, url: new URL('http://localhost/blocks/3/edit?restore=w1') },
}))
vi.mock('$lib/entities/guidebook/block/model/resources.svelte', () => ({
  blockDetail: () => ({
    get data() {
      // `device` is plain: a new `at.state` has it read again.
      void at.state
      return {
        areas: [{ id: device.areaId }],
        description: '',
        geolocation: device.geolocation,
        id: device.id,
        pending: device.pending,
        rawName: 'Ufo',
        uuid: device.uuid,
      }
    },
    phase: { kind: 'answered' },
  }),
}))
vi.mock('$lib/entities/guidebook/area/model/resources.svelte', () => ({
  areaDetail: (id: () => number) => ({
    get data() {
      return { areas: [], id: id(), name: 'Sektor', regionFk: 1 }
    },
    phase: { kind: 'answered' },
  }),
}))
// fallow-ignore-next-line code-duplication -- vi.mock is hoisted per file: each form test declares its own
vi.mock('$lib/entities/guidebook/block/geolocation/BlockGeolocationField.svelte', async () => ({
  default: (await import('$lib/entities/guidebook/block/geolocation/BlockGeolocationField.fixture.svelte')).default,
}))
vi.mock('$lib/map/picker/GeolocationPickerScreen.svelte', async () => ({
  default: (await import('$lib/entities/guidebook/block/geolocation/GeolocationPickerScreen.fixture.svelte')).default,
}))
vi.mock('$lib/components/display/text/MarkdownEditor/MarkdownEditor.svelte', () => ({ default: () => {} }))
vi.mock('$lib/map/explore/exploreData.svelte', () => ({
  createAreaPickerMapData: () => ({ areaExtent: undefined, mapData: {} }),
}))
vi.mock('$lib/map/locate/userLocation.svelte', () => ({ userLocation: () => ({ current: undefined }) }))
vi.mock('@grnyte/shared/entities/guidebook/block/permissions', () => ({ canEditBlock: () => true }))
vi.mock('$lib/entities/membership/user/model/resources.svelte', () => ({
  userById: () => ({ data: { id: 4, username: 'ada' }, phase: { kind: 'answered' } }),
}))
// fallow-ignore-next-line code-duplication -- vi.mock is hoisted per file: each form test declares its own
vi.mock('$lib/entities/guidebook/block/write/writes', () => ({ setBlockGeolocation, updateBlock }))
// fallow-ignore-next-line code-duplication -- vi.mock is hoisted per file: each form test declares its own
vi.mock('$lib/ui/connectivity/engine', () => ({
  awaitsServer: () => false,
  dismissRefusal: engine.dismissRefusal,
  refusals: engine.refusals,
  refusalsAnswered: () => true,
}))
// fallow-ignore-next-line code-duplication -- vi.mock is hoisted per file: each form test declares its own
vi.mock('$lib/ui/navigation/navigation.svelte', async (original) => ({
  ...(await original<object>()),
  exit: vi.fn(),
  syncSearchParams: vi.fn(),
}))
vi.mock('$lib/ui/context/global.svelte', () => ({
  getGlobalState: () => ({ regions: [], user: { id: 7 }, userRegions: [] }),
}))

it('restores a refused rename and a later pin move over the device row, and dismisses the notice on save', async () => {
  const rename = { description: '', id: '3', lat: '49.1', long: '11.5', name: 'Ufo links', was: { name: 'Ufo' } }
  const move = { id: 3, lat: 49.2, long: 11.6, was: { lat: 49.1, long: 11.5 } }
  engine.refusals.mockReturnValue([
    { args: JSON.stringify(move), id: 'w1', writes: [JSON.stringify(rename), JSON.stringify(move)] },
  ])
  render(Page)
  const name = (await screen.findByLabelText(/Block name/)) as HTMLInputElement

  expect(name.value).toBe('Ufo links')
  const [values, was] = await saved()

  expect(values).toMatchObject({ lat: '49.2', long: '11.6', name: 'Ufo links' })
  expect(was).toEqual({ name: 'Ufo', pin: { estimated: false, lat: 49.1, long: 11.5 } })
  await vi.waitFor(() => expect(engine.dismissRefusal).toHaveBeenCalledWith('w1'))
})

it('leaves the pin picker for the block once a move is kept on the device', async () => {
  vi.mocked(exit).mockClear()
  setBlockGeolocation.mockResolvedValueOnce({ queued: true })
  render(BlockEditor, { initialStep: 'pin', title: 'Move block' })
  await fireEvent.click(await screen.findByRole('button', { name: 'Done' }))

  await vi.waitFor(() => expect(exit).toHaveBeenCalledWith('/blocks/3'))
})

/** Opens the map picker, presses Done and answers what it sent. */
async function movedOnMap() {
  setBlockGeolocation.mockClear()
  render(BlockEditor, { initialStep: 'pin', title: 'Move block' })
  await fireEvent.click(await screen.findByRole('button', { name: 'Done' }))
  await vi.waitFor(() => expect(setBlockGeolocation).toHaveBeenCalledTimes(1))
  return setBlockGeolocation.mock.calls[0][0]
}

it('sends a move of an uploaded block that its mutator accepts', async () => {
  expect(setBlockGeolocationSchema.safeParse(await movedOnMap()).error).toBeUndefined()
})

it('sends one move for two taps on Done while the first waits for its answer', async () => {
  setBlockGeolocation.mockClear()
  setBlockGeolocation.mockReturnValueOnce(new Promise(() => {}))
  render(BlockEditor, { initialStep: 'pin', title: 'Move block' })
  const done = await screen.findByRole('button', { name: 'Done' })
  await fireEvent.click(done)
  await fireEvent.click(done)

  expect(setBlockGeolocation).toHaveBeenCalledTimes(1)
})

const pinConflict = [{ at: null, by: 4, field: 'pin' }]
const move = { id: 3, lat: 49.2, long: 11.6, was: { lat: 49.0, long: 11.4 } }

/** Opens the form restoring `write`, refused over the pin. */
async function restorePinConflict(write: object) {
  updateBlock.mockClear()
  engine.refusals.mockReturnValue([
    { args: JSON.stringify(write), conflicts: pinConflict, id: 'w1', writes: [JSON.stringify(write)] },
  ])
  render(Page)
  await screen.findByRole('radio', { name: 'ada' })
}

/** Saves, then answers the first update's values and `was`. */
async function saved() {
  await fireEvent.click(screen.getByRole('button', { name: 'Save' }))
  await vi.waitFor(() => expect(updateBlock).toHaveBeenCalled())
  return updateBlock.mock.calls[0]
}

it.each([
  ['a refused move', move],
  [
    'a refused edit that moved the pin',
    {
      description: '',
      id: '3',
      lat: '49.2',
      long: '11.6',
      name: 'Ufo',
      was: { pin: { estimated: false, lat: 49.0, long: 11.4 } },
    },
  ],
])('restores %s with its pin conflict, and Theirs sends no pin', async (_, write) => {
  // fallow-ignore-next-line code-duplication -- the route form's Theirs test reads alike over another entity
  await restorePinConflict(write)
  expect(screen.getByText('ada changed this while you were offline')).toBeTruthy()

  await fireEvent.click(screen.getByRole('radio', { name: 'ada' }))
  const [values, was] = await saved()

  expect(values).toMatchObject({ lat: '49.1', long: '11.5' })
  expect(was).toEqual({})
})

it('ghosts the device pin under Mine and the refused move under Theirs', async () => {
  await restorePinConflict(move)
  const ghost = () => JSON.parse(screen.getByLabelText('Other pin').textContent ?? 'null')

  expect(ghost()).toMatchObject({ lat: 49.1, long: 11.5 })
  await fireEvent.click(screen.getByRole('radio', { name: 'ada' }))
  expect(ghost()).toMatchObject({ lat: 49.2, long: 11.6 })
})

it('takes a pin changed after Theirs as Mine', async () => {
  await restorePinConflict(move)
  await fireEvent.click(screen.getByRole('radio', { name: 'ada' }))
  expect(screen.getByRole('radio', { name: 'ada' })).toHaveProperty('checked', true)

  await fireEvent.click(screen.getByRole('button', { name: 'Toggle estimate' }))

  expect(screen.getByRole('radio', { name: 'Mine' })).toHaveProperty('checked', true)
})

it('restores a refused move with Mine, written over the device pin', async () => {
  await restorePinConflict(move)
  const [values, was] = await saved()

  expect(values).toMatchObject({ lat: '49.2', long: '11.6' })
  expect(was).toEqual({ pin: { estimated: false, lat: 49.1, long: 11.5 } })
})

it('saves Mine over a pin moved while the form was open, replacing the device pin', async () => {
  updateBlock.mockClear()
  engine.refusals.mockReturnValue([])
  render(Page)
  await fireEvent.click(await screen.findByRole('button', { name: 'Toggle estimate' }))
  // Another member moved it meanwhile; the server refuses over the pin.
  device.geolocation = { estimated: false, lat: 49.3, long: 11.7 }
  updateBlock.mockImplementationOnce(() =>
    Promise.reject(refusal(formError('queued_fieldChanged'), 'pin', pinConflict)),
  )
  await fireEvent.click(screen.getByRole('button', { name: 'Save' }))
  await screen.findByRole('radio', { name: 'ada' })

  await fireEvent.click(screen.getByRole('button', { name: 'Save' }))
  await vi.waitFor(() => expect(updateBlock).toHaveBeenCalledTimes(2))

  expect(updateBlock.mock.calls[0][1]).toEqual({ pin: { estimated: false, lat: 49.1, long: 11.5 } })
  expect(updateBlock.mock.calls[1][1]).toEqual({ pin: { estimated: false, lat: 49.3, long: 11.7 } })
  device.geolocation = { estimated: false, lat: 49.1, long: 11.5 }
})

it('stays on Theirs over a pin the other member removed, and Mine brings the move back', async () => {
  device.geolocation = null
  // fallow-ignore-next-line code-duplication -- the Theirs pick before it reads alike over another device pin
  await restorePinConflict(move)
  await fireEvent.click(screen.getByRole('radio', { name: 'ada' }))

  expect(screen.getByRole('radio', { name: 'ada' })).toHaveProperty('checked', true)
  await fireEvent.click(screen.getByRole('radio', { name: 'Mine' }))
  const [values] = await saved()

  expect(values).toMatchObject({ lat: '49.2', long: '11.6' })
  device.geolocation = { estimated: false, lat: 49.1, long: 11.5 }
})

it('moves the pin from the one a refused move conflicted with on the next Done', async () => {
  engine.refusals.mockReturnValue([])
  setBlockGeolocation.mockClear()
  setBlockGeolocation.mockImplementationOnce(() => {
    device.geolocation = { estimated: false, lat: 49.3, long: 11.7 }
    return Promise.reject(refusal(formError('queued_fieldChanged'), 'pin', pinConflict))
  })
  render(BlockEditor, { initialStep: 'pin', title: 'Move block' })
  const done = await screen.findByRole('button', { name: 'Done' })
  await fireEvent.click(done)
  await vi.waitFor(() => expect(setBlockGeolocation).toHaveBeenCalledTimes(1))
  await new Promise((resolve) => setTimeout(resolve))
  await fireEvent.click(done)
  await vi.waitFor(() => expect(setBlockGeolocation).toHaveBeenCalledTimes(2))

  expect(setBlockGeolocation.mock.calls[0][0]).toMatchObject({ was: { lat: 49.1, long: 11.5 } })
  expect(setBlockGeolocation.mock.calls[1][0]).toMatchObject({ was: { lat: 49.3, long: 11.7 } })
  device.geolocation = { estimated: false, lat: 49.1, long: 11.5 }
})

it('names a block made offline by its uuid when saving the form and moving its pin', async () => {
  device.id = -5
  engine.refusals.mockReturnValue([])
  updateBlock.mockClear()
  render(Page)
  await screen.findByLabelText(/Block name/)
  const [values] = await saved()
  setBlockGeolocation.mockClear()
  render(BlockEditor, { initialStep: 'pin', title: 'Move block' })
  await fireEvent.click(await screen.findByRole('button', { name: 'Done' }))

  expect(values).toMatchObject({ id: device.uuid })
  await vi.waitFor(() => expect(setBlockGeolocation).toHaveBeenCalledWith(expect.objectContaining({ id: device.uuid })))
  device.id = 3
})

const pinAt = (lat: number, estimated = false) => ({ estimated, lat, long: 11.5 })
const pinEdit = (pin: null | ReturnType<typeof pinAt>, was: null | ReturnType<typeof pinAt>) => ({
  description: '',
  estimated: pin?.estimated ? 'true' : '',
  id: '3',
  lat: pin == null ? '' : String(pin.lat),
  long: pin == null ? '' : String(pin.long),
  name: 'Ufo',
  was: { pin: was },
})
const pinMove = (to: number, from: number) => ({ id: 3, lat: to, long: 11.5, was: { lat: from, long: 11.5 } })

/** The device shows `shown` and waits for the server's copy, with `writes` refused. */
function refuseWhilePending(shown: null | ReturnType<typeof pinAt>, writes: object[]) {
  Object.assign(device, { geolocation: shown, pending: true })
  updateBlock.mockClear()
  engine.refusals.mockReturnValue([{ args: '{}', id: 'w1', writes: writes.map((write) => JSON.stringify(write)) }])
}
const synced = () => Object.assign(device, { geolocation: pinAt(49.1), pending: false })

it.each([
  ['edit', pinAt(49.2), [pinEdit(pinAt(49.2), pinAt(49.1))], pinAt(49.1)],
  ['first pin', pinAt(49.2), [pinEdit(pinAt(49.2), null)], null],
  ['move of a rough guess', pinAt(49.2, true), [pinMove(49.2, 49.1)], pinAt(49.1, true)],
  [
    'move and a later rough-guess flag',
    pinAt(49.2, true),
    [pinMove(49.2, 49.1), pinEdit(pinAt(49.2, true), pinAt(49.2))],
    pinAt(49.1),
  ],
])('sends a refused %s the device still shows, with the pin it replaced', async (_, shown, writes, replaced) => {
  refuseWhilePending(shown, writes)
  render(Page)
  await screen.findByLabelText(/Block name/)
  const [values, was] = await saved()
  synced()

  expect(values).toMatchObject({ estimated: shown.estimated ? 'true' : '', lat: '49.2', long: '11.5' })
  expect(was).toEqual({ pin: replaced })
})

it('sends a refused removal of a rough guess the device still shows, and pins anew without the flag', async () => {
  refuseWhilePending(null, [pinEdit(null, pinAt(49.1, true))])
  render(Page)
  await screen.findByLabelText(/Block name/)
  await fireEvent.click(screen.getByRole('button', { name: 'Pick location' }))
  await fireEvent.click(await screen.findByRole('button', { name: 'Done' }))
  const [values, was] = await saved()
  synced()

  expect(values).toMatchObject({ estimated: '' })
  expect(was).toEqual({ pin: pinAt(49.1, true) })
})

it('moves the pin on the map from the one a refused move replaced', async () => {
  refuseWhilePending(pinAt(49.2), [pinMove(49.2, 49.1)])
  const move = await movedOnMap()
  synced()

  expect(move).toMatchObject({ was: { lat: 49.1, long: 11.5 } })
})

it('takes the pin of the next block when the form stays open across two', async () => {
  synced()
  engine.refusals.mockReturnValue([])
  updateBlock.mockClear()
  const { uuid } = device
  render(Page)
  await screen.findByLabelText(/Block name/)
  Object.assign(device, { geolocation: pinAt(50.5), id: 4, uuid: 'b0000000-0000-4000-8000-000000000004' })
  at.state = {}
  await settle()
  await fireEvent.click(screen.getByRole('button', { name: 'Toggle estimate' }))
  const [values, was] = await saved()
  Object.assign(device, { id: 3, uuid })
  synced()

  expect(values).toMatchObject({ id: '4', lat: '50.5' })
  expect(was).toEqual({ pin: pinAt(50.5) })
})

it('keeps an unsaved name and pin when another member moves the block to another area', async () => {
  synced()
  engine.refusals.mockReturnValue([])
  updateBlock.mockClear()
  render(Page)
  await fireEvent.input(await screen.findByLabelText(/Block name/), { target: { value: 'Ufo links' } })
  await fireEvent.click(screen.getByRole('button', { name: 'Toggle estimate' }))
  device.areaId = 7
  at.state = {}
  await settle()
  const [values, was] = await saved()
  device.areaId = 2

  expect(values).toMatchObject({ areaId: '7', estimated: 'true', name: 'Ufo links' })
  expect(was).toEqual({ name: 'Ufo', pin: pinAt(49.1) })
})
