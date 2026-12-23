import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { m } from '../../paraglide/messages'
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

  it('replaces the toast on screen, and tells it that nobody acted', async () => {
    const onClose = vi.fn()
    toaster.create({ onClose, title: 'Moved', type: 'success' })
    await advance(4000)
    toaster.create({ title: 'Saved', type: 'success' })
    expect(titles()).toEqual(['Saved'])
    expect(onClose.mock.calls).toEqual([[false]])
    await advance(4900)
    expect(titles()).toEqual(['Saved'])
  })

  it('keeps a failure from what comes after it, and shows the newest of those for its full time', async () => {
    const onClose = vi.fn()
    toaster.create({ title: 'Failed', type: 'error' })
    toaster.create({ onClose, title: 'Saved', type: 'success' })
    toaster.create({ title: 'Saved again', type: 'success' })
    expect(onClose.mock.calls).toEqual([[false]])
    await advance(7900)
    expect(titles()).toEqual(['Failed'])
    await advance(200)
    expect(titles()).toEqual(['Saved again'])
    await advance(4700)
    expect(titles()).toEqual(['Saved again'])
    await advance(300)
    expect(titles()).toEqual([])
  })

  it.each([
    ['a newer failure', { title: 'Next', type: 'error' as const }],
    ['a toast with an Undo', undoToast({ message: 'Next', onUndo: vi.fn() })],
  ])('replaces a failure with %s, and drops what waits', (_what, next) => {
    const onClose = vi.fn()
    toaster.create({ title: 'Failed', type: 'error' })
    toaster.create({ onClose, title: 'Saved', type: 'success' })
    toaster.create(next)
    expect(titles()).toEqual(['Next'])
    expect(onClose.mock.calls).toEqual([[false]])
    for (const { id } of toaster.visible()) toaster.dismiss(id)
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

  it('gives a toast its time again after the app was away', async () => {
    toaster.create({ title: 'Failed', type: 'error' })
    await advance(7000)
    toaster.pause()
    toaster.create({ title: 'Made while away', type: 'success' })
    await advance(60_000)
    toaster.resume()
    await advance(7900)
    expect(titles()).toEqual(['Failed'])
    await advance(200)
    expect(titles()).toEqual(['Made while away'])
  })

  it('gives a covered Undo its time again after the app was away, before it is back on screen', async () => {
    toaster.create(undoToast({ duration: 6000, message: 'Removed', onUndo: () => {} }))
    toaster.create({ title: 'Failed', type: 'error' })
    toaster.pause()
    toaster.resume()
    await advance(8100)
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
    toaster.create({ onClose, title: 'Failed', type: 'error' })
    toaster.create({ onClose, title: 'Saved', type: 'success' })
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

  it('comes back after what has no action, and is not told that it closed', async () => {
    const onClose = vi.fn()
    toaster.create(undoToast({ message: 'Block deleted', onClose, onUndo: vi.fn() }))
    toaster.create({ title: 'Failed', type: 'error' })
    toaster.create({ title: 'Saved', type: 'success' })
    expect(titles()).toEqual(['Failed'])
    await advance(8100)
    expect(titles()).toEqual(['Saved'])
    await advance(5000)
    expect(titles()).toEqual(['Block deleted'])
    expect(onClose).not.toHaveBeenCalled()
  })

  it('goes for a newer Undo, also while something covers it', () => {
    const onClose = vi.fn()
    toaster.create(undoToast({ message: 'Block deleted', onClose, onUndo: vi.fn() }))
    toaster.create({ title: 'Saved', type: 'success' })
    const id = toaster.create(undoToast({ message: 'Sector deleted', onUndo: vi.fn() }))
    expect(titles()).toEqual(['Sector deleted'])
    expect(onClose.mock.calls).toEqual([[false]])
    toaster.dismiss(id)
    expect(titles()).toEqual([])
  })

  it("keeps to its caller's time while something covers it", async () => {
    const onClose = vi.fn()
    toaster.create(undoToast({ duration: 3000, message: 'Member removed', onClose, onUndo: vi.fn() }))
    await advance(1000)
    toaster.create({ title: 'Saved', type: 'success' })
    await advance(2100)
    expect(titles()).toEqual(['Saved'])
    expect(onClose.mock.calls).toEqual([[false]])
    await advance(3000)
    expect(titles()).toEqual([])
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

  it.each([
    ['closed', (id: number) => toaster.dismiss(id)],
    ['replaced', () => toaster.create(undoToast({ message: 'Next', onUndo: vi.fn() }))],
  ])('says it was undone when it is %s while the undo runs', async (_how, end) => {
    const onClose = vi.fn()
    const id = toaster.create(undoToast({ message: 'Moved', onClose, onUndo: () => new Promise(() => {}) }))
    void toaster.act(id)
    end(id)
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
    expect(titles()).toEqual([m.error_generic_title()])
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
    expect(toaster.visible()).toMatchObject([{ title: m.error_generic_title(), type: 'error' }])
  })
})
