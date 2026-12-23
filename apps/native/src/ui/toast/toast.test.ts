import en from '@grnyte/shared/messages/en'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createToaster, undoToast } from './toast'

let toaster: ReturnType<typeof createToaster>
const titles = () => toaster.visible().map((toast) => toast.title)
/** A toaster with its host mounted. */
const hosted = (options?: Parameters<typeof createToaster>[0]) => {
  const made = createToaster(options)
  made.subscribe(() => {})
  return made
}
const advance = (ms: number) => vi.advanceTimersByTimeAsync(ms)

beforeEach(() => {
  vi.useFakeTimers()
  toaster = hosted()
})
afterEach(() => vi.useRealTimers())

describe('the toaster', () => {
  it('shows a toast for 5 s', async () => {
    toaster.create({ title: 'Saved', type: 'success' })
    await advance(4900)
    expect(titles()).toEqual(['Saved'])
    await advance(200)
    expect(titles()).toEqual([])
  })

  it('shows a failure for 8 s', async () => {
    toaster.create({ title: 'Failed', type: 'error' })
    await advance(7900)
    expect(titles()).toEqual(['Failed'])
    await advance(200)
    expect(titles()).toEqual([])
  })

  it('shows 3 at once, and gives a waiting one its full time from when it shows', async () => {
    for (const title of ['1', '2', '3', '4']) toaster.create({ title, type: 'info' })
    expect(titles()).toEqual(['1', '2', '3'])
    await advance(5100)
    expect(titles()).toEqual(['4'])
    await advance(4700)
    expect(titles()).toEqual(['4'])
    await advance(300)
    expect(titles()).toEqual([])
  })

  it('takes the time the system asks for', async () => {
    toaster = hosted({ timeout: async (ms) => ms * 2 })
    toaster.create({ title: 'Saved', type: 'success' })
    await advance(9900)
    expect(titles()).toEqual(['Saved'])
    await advance(200)
    expect(titles()).toEqual([])
  })

  it('tells its readers of every change, with a new list each time', () => {
    const seen: unknown[] = []
    const stop = toaster.subscribe(() => seen.push(toaster.visible()))
    const id = toaster.create({ title: 'Saved', type: 'success' })
    toaster.dismiss(id)
    stop()
    toaster.create({ title: 'Unheard', type: 'info' })
    expect(seen).toHaveLength(2)
    expect(seen[0]).not.toBe(seen[1])
    // `useSyncExternalStore` renders forever on a new list per read.
    expect(toaster.visible()).toBe(toaster.visible())
  })

  it('keeps its own time when the system does not answer', async () => {
    toaster = hosted({ timeout: () => Promise.reject(new Error('no answer')) })
    toaster.create({ title: 'Saved', type: 'success' })
    await advance(5100)
    expect(titles()).toEqual([])
  })

  it('shows a waiting failure before what waited longer', () => {
    for (const title of ['1', '2', '3', '4']) toaster.create({ title, type: 'info' })
    for (const title of ['first failure', 'second failure']) toaster.create({ title, type: 'error' })
    expect(titles()).toEqual(['1', '2', '3'])
    for (const { id } of toaster.visible()) toaster.dismiss(id)
    expect(titles()).toEqual(['first failure', 'second failure', '4'])
  })

  it('gives a toast its time again after the app was away', async () => {
    toaster.create({ title: 'Failed', type: 'error' })
    await advance(7000)
    toaster.pause()
    toaster.create({ title: 'Made while away', type: 'success' })
    await advance(60_000)
    expect(titles()).toEqual(['Failed', 'Made while away'])
    toaster.resume()
    await advance(4900)
    expect(titles()).toEqual(['Failed', 'Made while away'])
    await advance(3200)
    expect(titles()).toEqual([])
  })

  it('starts one time only when the app was away while the system answered', async () => {
    const answers: (() => void)[] = []
    toaster = hosted({ timeout: (ms) => new Promise((resolve) => answers.push(() => resolve(ms))) })
    const action = { label: 'Undo', onPress: () => new Promise(() => {}) }
    const id = toaster.create({ action, title: 'Moved', type: 'info' })
    toaster.pause()
    toaster.resume()
    for (const answer of answers) answer()
    await advance(0)
    void toaster.act(id)
    await advance(6000)
    expect(titles()).toEqual(['Moved'])
  })

  it('drops a toast made with no host, so that it does not show in the next session', () => {
    const between = createToaster()
    between.create({ title: 'Of the account before', type: 'info' })
    between.subscribe(() => {})
    expect(between.visible()).toEqual([])
  })

  it('drops everything on a clear, the waiting ones and their callbacks included', async () => {
    const onClose = vi.fn()
    for (const title of ['1', '2', '3', '4']) toaster.create({ onClose, title, type: 'info' })
    toaster.clear()
    await advance(20_000)
    expect(titles()).toEqual([])
    expect(onClose).not.toHaveBeenCalled()
  })
})

describe('an Undo toast', () => {
  it('stays until it is closed, and says it was not undone', async () => {
    const onClose = vi.fn()
    const id = toaster.create(undoToast({ message: 'Route deleted', onClose, onUndo: vi.fn() }))
    await advance(600_000)
    expect(titles()).toEqual(['Route deleted'])
    toaster.dismiss(id)
    toaster.dismiss(id)
    expect(onClose.mock.calls).toEqual([[false]])
  })

  it('goes after the time its caller gives', async () => {
    toaster.create(undoToast({ duration: 10_000, message: 'Moved', onUndo: vi.fn() }))
    await advance(10_100)
    expect(titles()).toEqual([])
  })

  it('stays open and pending past its time until the undo is done, and runs it once', async () => {
    let finish = () => {}
    const onClose = vi.fn()
    const onUndo = vi.fn(() => new Promise<void>((resolve) => (finish = resolve)))
    const id = toaster.create(undoToast({ duration: 1000, message: 'Moved', onClose, onUndo }))
    await advance(500)
    void toaster.act(id)
    void toaster.act(id)
    await advance(5000)
    expect(toaster.visible()).toMatchObject([{ busy: true, title: 'Moved' }])
    expect(onUndo).toHaveBeenCalledTimes(1)
    finish()
    await advance(0)
    expect(titles()).toEqual([])
    expect(onClose.mock.calls).toEqual([[true]])
  })

  it('says it was undone when it is closed while the undo runs', async () => {
    const onClose = vi.fn()
    const id = toaster.create(undoToast({ message: 'Moved', onClose, onUndo: () => new Promise(() => {}) }))
    void toaster.act(id)
    toaster.dismiss(id)
    expect(onClose.mock.calls).toEqual([[true]])
  })

  it('reports a failure after its toast was closed', async () => {
    let fail = () => {}
    const onUndo = () => new Promise((_resolve, reject) => (fail = () => reject(new Error('refused'))))
    const id = toaster.create(undoToast({ message: 'Moved', onUndo }))
    const acting = toaster.act(id)
    toaster.dismiss(id)
    fail()
    await acting
    expect(titles()).toEqual([en.error_generic_title])
  })

  it('reports no failure once everything was cleared', async () => {
    let fail = () => {}
    const onUndo = () => new Promise((_resolve, reject) => (fail = () => reject(new Error('refused'))))
    const acting = toaster.act(toaster.create(undoToast({ message: 'Moved', onUndo })))
    toaster.clear()
    fail()
    await acting
    expect(titles()).toEqual([])
  })

  it.each([
    ['rejects', () => Promise.reject(new Error('refused'))],
    [
      'throws',
      () => {
        throw new Error('broken')
      },
    ],
  ])('says so when the undo %s', async (_how, onUndo) => {
    const id = toaster.create(undoToast({ message: 'Moved', onUndo }))
    await toaster.act(id)
    expect(toaster.visible()).toMatchObject([{ title: en.error_generic_title, type: 'error' }])
  })
})
