import { flushSync } from 'svelte'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { createSaveState, type SaveState } from './save.svelte'

const read = $state({ answered: true, count: 0, saved: false })
const pending: (() => void)[] = []
const sent: { entityId: number; saved: boolean }[] = []
const route = $state({ id: 7 })

vi.mock('../model/resources.svelte', () => ({
  isFavorited: () => ({
    get data() {
      return read.saved
    },
    phase: { empty: false, kind: 'answered' },
  }),
  saveCount: () => ({
    get data() {
      return read.count
    },
    get phase() {
      return read.answered ? { empty: false, kind: 'answered' } : { kind: 'arriving' }
    },
  }),
}))
const failing = vi.hoisted(() => ({ next: undefined as Error | undefined }))
vi.mock('./writes', () => ({
  saveFavorite: (args: { entityId: number; saved: boolean }) => {
    if (failing.next) return Promise.reject(failing.next)
    sent.push(args)
    return new Promise<void>((resolve) => pending.push(resolve))
  },
}))
const notifyError = vi.hoisted(() => vi.fn())
vi.mock('$lib/ui/context/toast/toast', () => ({ notifyError }))

let state: SaveState
let cleanup: () => void

beforeEach(() => {
  read.answered = true
  read.saved = false
  read.count = 4
  pending.length = 0
  sent.length = 0
  route.id = 7
  failing.next = undefined
  notifyError.mockClear()
  cleanup = $effect.root(() => {
    state = createSaveState(
      () => 1,
      () => 'route',
      () => route.id,
    )
  })
  flushSync()
})

afterEach(() => cleanup())

it('shows the read, which a queued tap writes on the device at once', () => {
  read.saved = true
  read.count = 5
  flushSync()

  expect(state.saved).toBe(true)
  expect(state.count).toBe(5)
})

it('sends the opposite of what the read shows', async () => {
  read.saved = true
  void state.toggle()
  await vi.waitFor(() => expect(sent).toHaveLength(1))

  expect(sent[0]).toMatchObject({ entityId: 7, saved: false })
})

it('shows no count until the count answers', () => {
  read.answered = false
  flushSync()

  expect(state.count).toBe(0)
})

it('reports a tap that could not be queued', async () => {
  failing.next = new Error('quota')
  await state.toggle()

  expect(notifyError).toHaveBeenCalledWith(failing.next)
})

it('sends the tap for the route shown when it was made', async () => {
  const tapped = state.toggle()
  route.id = 8
  flushSync()
  pending[0]?.()
  await tapped

  expect(sent.map(({ entityId }) => entityId)).toEqual([7])
})
