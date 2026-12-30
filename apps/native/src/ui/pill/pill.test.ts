import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createPill, type PillOffer } from './pill'

const action = (label: string, onPress = () => {}): PillOffer => ({
  icon: 'arrow-up-down',
  kind: 'action',
  label,
  onPress,
})
const search = (onDismiss = () => {}): PillOffer => ({
  announcement: 'Map shows matches for Egg',
  dismissLabel: 'Clear search',
  icon: 'search',
  kind: 'dismiss',
  label: 'Egg',
  onDismiss,
})
const loadingMap: PillOffer = { kind: 'status', label: 'Loading map…' }
const syncing: PillOffer = { kind: 'syncing' }

let pill: ReturnType<typeof createPill>
const onScreen = () => pill.items()[0]?.offer
const advance = (ms: number) => vi.advanceTimersByTime(ms)
const expectSyncingAfterDelay = () => {
  advance(240)
  expect(onScreen()).toBeUndefined()
  advance(20)
  expect(onScreen()).toEqual(syncing)
}

beforeEach(() => {
  vi.useFakeTimers()
  pill = createPill()
})
afterEach(() => vi.useRealTimers())

describe('when the pill shows', () => {
  it('waits 250 ms before showing a status', () => {
    pill.offer('a', syncing)
    expectSyncingAfterDelay()
  })

  it('shows nothing for a sync that is over sooner', () => {
    pill.offer('a', syncing)
    advance(200)
    pill.offer('a', undefined)
    advance(1000)
    expect(onScreen()).toBeUndefined()
  })

  it('does not restart the delay when one offer hands over to another, or changes its text', () => {
    pill.offer('a', syncing)
    advance(100)
    pill.offer('b', { kind: 'status', label: 'Uploading 1 of 3 changes' })
    advance(100)
    pill.offer('b', { kind: 'status', label: 'Uploading 2 of 3 changes' })
    advance(60)
    expect(onScreen()).toEqual({ kind: 'status', label: 'Uploading 2 of 3 changes' })
  })

  it('shows an action and a dismissible state at once', () => {
    pill.offer('a', search())
    expect(onScreen()).toMatchObject({ label: 'Egg' })
    pill.offer('b', action('3 new'))
    expect(onScreen()).toMatchObject({ label: '3 new' })
  })

  it('shows a status that cannot wait at once, also while another waits', () => {
    pill.offer('a', syncing)
    pill.offer('b', { kind: 'syncing', now: true })
    expect(onScreen()).toMatchObject({ kind: 'syncing' })
  })

  it('gives the same list to every read until it changes', () => {
    expect(pill.items()).toBe(pill.items())
    pill.offer('a', action('3 new'))
    expect(pill.items()).toBe(pill.items())
  })

  it('lingers 200 ms with the latest label', () => {
    pill.offer('a', action('3 new'))
    pill.offer('a', action('7 new'))
    pill.offer('a', undefined)
    advance(190)
    expect(onScreen()).toMatchObject({ label: '7 new' })
    advance(20)
    expect(onScreen()).toBeUndefined()
  })

  it('does not linger longer for a second withdrawal', () => {
    pill.offer('a', action('3 new'))
    pill.offer('a', undefined)
    advance(150)
    pill.offer('b', undefined)
    advance(60)
    expect(onScreen()).toBeUndefined()
  })

  it('does nothing when pressed while it lingers', () => {
    const pressed = vi.fn()
    pill.offer('a', action('3 new', pressed))
    pill.offer('a', undefined)
    const left = onScreen()
    if (left?.kind === 'action') left.onPress()
    pill.offer('b', search(pressed))
    pill.offer('b', undefined)
    const cleared = onScreen()
    if (cleared?.kind === 'dismiss') cleared.onDismiss()
    expect([left?.kind, cleared?.kind]).toEqual(['action', 'dismiss'])
    expect(pressed).not.toHaveBeenCalled()
  })

  it('shows again at once when wanted back while it lingers', () => {
    pill.offer('a', syncing)
    advance(300)
    pill.offer('a', undefined)
    advance(100)
    pill.offer('a', loadingMap)
    expect(onScreen()).toEqual(loadingMap)
    advance(1000)
    expect(onScreen()).toEqual(loadingMap)
  })

  it('starts the delay over when a status withdrawn before it showed is wanted again', () => {
    pill.offer('a', syncing)
    advance(100)
    pill.offer('a', undefined)
    advance(140)
    pill.offer('a', syncing)
    expectSyncingAfterDelay()
  })
})

describe('what the pill shows', () => {
  it('ranks an action over a status over a dismissible state over syncing, whatever came first', () => {
    const labels = () => {
      const shown = onScreen()
      return shown == null || shown.kind === 'syncing' ? shown?.kind : shown.label
    }
    pill.offer('action', action('3 new'))
    pill.offer('sync', syncing)
    pill.offer('dismiss', search())
    pill.offer('status', loadingMap)
    expect(labels()).toBe('3 new')
    pill.offer('action', undefined)
    expect(labels()).toBe('Loading map…')
    pill.offer('status', undefined)
    expect(labels()).toBe('Egg')
    pill.offer('dismiss', undefined)
    expect(labels()).toBe('syncing')
  })

  it('tells its readers when it changes, and no longer once they leave', () => {
    const heard = vi.fn()
    const stop = pill.subscribe(heard)
    pill.offer('a', action('3 new'))
    expect(heard).toHaveBeenCalledTimes(1)
    stop()
    pill.offer('a', action('4 new'))
    expect(heard).toHaveBeenCalledTimes(1)
  })
})
