// @vitest-environment jsdom
import type { Conflict } from '@grnyte/shared/queue/queue'
import { act } from 'react'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import type { Saved } from '../../actions/saveQueued'
import { draw } from '../../fields/tapped/sheet/hook.harness'
import type { Refused } from '../../refused/withRefused'
import { useEditForm } from './useEditForm'
import { SLIDE } from './useRested'

const guard = vi.hoisted(() => ({ asks: false }))
vi.mock('react-native', () => ({ Keyboard: { addListener: () => ({ remove: () => undefined }) }, Platform: {} }))
vi.mock('@powersync/react', () => ({ usePowerSync: () => ({}), useQuery: () => ({ data: [] }) }))
vi.mock('../../../sync/collections', () => ({ useSignedIn: () => ({ account: 'a' }) }))
vi.mock('../../../sync/read/useSynced', () => ({ useSynced: () => true }))
vi.mock('../../../account/useReader', () => ({ useReader: () => ({ id: 1 }) }))
vi.mock('../../../ui/toast/toaster', () => ({ toaster: { create: () => undefined } }))
vi.mock('../../../feedback/haptics', () => ({ saveFailed: () => undefined }))
vi.mock('../../refused/keptRefusal', () => ({
  saveAgain: (_db: unknown, _of: unknown, save: (form: unknown) => Promise<Saved>, form: unknown) => save(form),
}))
vi.mock('../../useLeaveGuard', () => ({
  useLeaveGuard: (changed: boolean) => {
    guard.asks = changed
    return { cancel: () => undefined, finish: () => undefined }
  },
}))

beforeEach(() => {
  vi.useFakeTimers()
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true)
})
afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

const rest = () => act(() => vi.advanceTimersByTime(SLIDE))

type Route = { grade: number; name: string; tags: string[]; text: string }
type Row = { pending: null | number; values: Route }

const FIRST: Route = { grade: 5, name: 'Arete', tags: ['SD', 'high'], text: 'Old' }
const THEIRS: Route = { grade: 8, name: 'Left Arete', tags: ['SD', 'high', 'benchmark'], text: 'New' }
const refusedFor = (...fields: string[]): Saved => ({
  conflicts: fields.map((field): Conflict => ({ at: null, by: null, field })),
  refusal: { code: 'conflict' } as never,
})
const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b)

/** A form on a row that the device and the server change under it. */
function start(
  row: null | Row = { pending: null, values: FIRST },
  refused?: Refused<Route>,
  state: 'ready' | 'waiting' = 'ready',
) {
  let live = row
  let seed = row?.values
  let form!: ReturnType<typeof useEditForm<Route>>
  let answer: Saved = { waiting: false }
  const save = vi.fn(async (_edit: { values: Route; was: Partial<Route> }) => answer)
  const render = draw(() => {
    form = useEditForm<Route>({
      lists: { tags: String },
      live: live ?? undefined,
      refused,
      replaced: (from, to) =>
        Object.fromEntries(
          Object.entries(from).filter(([field, value]) => !same(value, to[field as keyof Route])),
        ) as Partial<Route>,
      save,
      seed,
      state,
    })
  })
  return {
    change: (change: Partial<Route>) => act(() => form.onChange(change)),
    enter: (name: string, on: boolean) => act(() => form.entering.hold(name, on)),
    form: () => form,
    opens: (values: Route) => {
      seed = values
      live = { pending: null, values }
      render()
    },
    save: async (saved: Saved) => {
      answer = saved
      await act(async () => void (await form.submit()))
      return save.mock.lastCall![0]
    },
    sync: (values: Partial<Route>, pending: null | number = null) => {
      live = { pending, values: { ...FIRST, ...values } }
      render()
    },
  }
}

it('opens before its row is read, and shows the row then', () => {
  const { form, opens } = start(null)
  expect(form()).toMatchObject({ state: 'waiting', versions: {} })
  expect(form().values).toBeUndefined()
  expect(guard.asks).toBe(false)
  opens(FIRST)
  expect(form().values).toEqual(FIRST)
  expect(guard.asks).toBe(false)
})

it('changes nothing by itself while no save was refused for a conflict', async () => {
  const { change, form, save, sync } = start()
  change({ name: 'Mine' })
  sync(THEIRS)
  expect(form().values).toEqual({ ...FIRST, name: 'Mine' })
  await save({ refusal: { code: 'refused' } as never })
  rest()
  expect(form().values).toEqual({ ...FIRST, name: 'Mine' })
})

it('takes over what others changed once a save was refused, and the next save undoes none of it', async () => {
  const { change, form, save, sync } = start()
  change({ grade: 6, tags: ['SD', 'project'] })
  await save(refusedFor('grade'))
  rest()
  // The refused value stands in the row until the server's copy comes.
  sync({ grade: 6, tags: ['SD', 'project'] }, 1)
  expect(form().values).toEqual({ ...FIRST, grade: 6, tags: ['SD', 'project'] })
  sync(THEIRS)
  const shown = { grade: 6, name: 'Left Arete', tags: ['SD', 'benchmark', 'project'], text: 'New' }
  expect(form().values).toEqual(shown)
  expect(form().conflicts.grade).toMatchObject({ choice: { side: 'mine' }, other: 8 })
  expect(form().versions).toEqual({ grade: '0-0', name: '1-0', tags: '1-0', text: '1-0' })
  expect(await save({ waiting: false })).toEqual({ values: shown, was: { grade: 8, tags: THEIRS.tags } })
})

it('takes over a copy that was on the device before the save, and a later one too', async () => {
  const { change, form, save, sync } = start()
  change({ grade: 6 })
  sync(THEIRS)
  await save(refusedFor('grade'))
  // While the rows still slide apart for the choice.
  expect(form().values).toEqual({ ...FIRST, grade: 6 })
  rest()
  expect(form().values).toEqual({ ...THEIRS, grade: 6 })
  sync({ ...THEIRS, text: 'Newer' })
  expect(form().values?.text).toBe('Newer')
  expect(form().versions.text).toBe('2-0')
})

it('keeps a changed field for the server to refuse', async () => {
  const { change, form, save, sync } = start()
  change({ grade: 6, text: 'Mine' })
  await save(refusedFor('grade'))
  rest()
  sync(THEIRS)
  expect(form().values?.text).toBe('Mine')
  expect(await save(refusedFor('text'))).toMatchObject({ was: { text: 'Old' } })
  expect(form().conflicts.text).toMatchObject({ other: 'New' })
})

it('leaves a field alone while it is being entered, and only that one', async () => {
  const { change, enter, form, save, sync } = start()
  change({ grade: 6 })
  await save(refusedFor('grade'))
  rest()
  enter('tags', true)
  sync(THEIRS)
  expect(form().values).toEqual({ ...THEIRS, grade: 6, tags: FIRST.tags })
  // Done hands over a list that started from the old one.
  change({ tags: ['SD', 'high', 'project'] })
  enter('tags', false)
  expect(form().values?.tags).toEqual(['SD', 'high', 'benchmark', 'project'])
})

it('asks nothing on leaving a reopened edit that only took something over', () => {
  const values = { ...FIRST, grade: 6, tags: ['SD', 'high', 'project'] }
  const choice = { again: false, at: null, by: null, field: 'grade', mine: 6, picks: 0, theirs: 8, was: 5 }
  const refused = {
    form: { choices: [choice], seed: FIRST, values },
    reason: {},
    refusal: {},
  } as unknown as Refused<Route>
  const { change, form, sync } = start({ pending: null, values: FIRST }, refused)
  rest()
  sync(THEIRS)
  expect(form().values).toEqual({ ...THEIRS, grade: 6, tags: ['SD', 'high', 'benchmark', 'project'] })
  expect(guard.asks).toBe(false)
  change({ text: 'Mine' })
  expect(guard.asks).toBe(true)
})

it('shows a refusal only once it shows the values it is about', () => {
  const at = { code: 'refused', field: 'name', known: true, message: 'Taken' }
  const refused = {
    form: { choices: [], seed: FIRST, values: FIRST },
    reason: { at },
    refusal: {},
  } as unknown as Refused<Route>
  expect(start(undefined, refused, 'waiting').form()).toMatchObject({ refusal: undefined, state: 'waiting' })
  expect(start(undefined, refused).form()).toMatchObject({ refusal: at, state: 'ready' })
})
