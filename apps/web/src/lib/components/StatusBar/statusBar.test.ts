import { m } from '$lib/paraglide/messages'
import { describe, expect, it } from 'vitest'
import { resolveStatus } from './statusBar'

describe('resolveStatus', () => {
  it('shows nothing when online and connected', () => {
    expect(resolveStatus(true, 'connected', false)).toBeNull()
  })

  it('offline wins over a sync that is merely retrying', () => {
    for (const connection of ['connected', 'connecting'] as const) {
      const status = resolveStatus(false, connection, false)
      expect(status).toMatchObject({ icon: 'no-signal', tone: 'preset-tonal-warning' })
      expect(status?.action).toBeUndefined()
    }
  })

  it('offers no reload while the sync reconnects', () => {
    const transient = resolveStatus(true, 'connecting', false)
    expect(transient).toMatchObject({ role: 'status' })
    expect(transient?.action).toBeUndefined()
  })

  it('offers a reload when this document is running an older build', () => {
    expect(resolveStatus(true, 'connected', true)).toMatchObject({
      action: 'reload',
      message: m.status_updateReady,
      // `status`, not `alert`: nothing is broken, and the swap happens by itself at the next
      // screen change. An alert would interrupt a screen reader over a routine deploy.
      role: 'status',
    })
  })

  it('ranks an update below everything that says something is wrong', () => {
    // The update branch is last on purpose, so this is the whole of that ordering. A deploy lands
    // while a reader is offline or mid-reconnect just as often as it lands on a healthy client,
    // and "a new version is ready" over the top of "you're offline" is a contradiction.
    expect(resolveStatus(true, 'connected', true, 'stalled')).toMatchObject({ message: m.status_notSyncing })
    expect(resolveStatus(false, 'connected', true)).toMatchObject({ icon: 'no-signal' })
    expect(resolveStatus(true, 'connecting', true)).toMatchObject({ detail: m.status_reconnectingDetail })
  })

  it('says catching up after a stale return, unless the sync has not reconnected for the hold', () => {
    expect(resolveStatus(true, 'connected', true, 'catchingUp')).toMatchObject({ detail: m.status_catchingUpDetail })
    expect(resolveStatus(true, 'connecting', false, 'catchingUp')).toMatchObject({
      detail: m.status_reconnectingDetail,
    })
    expect(resolveStatus(true, 'connecting', false, 'stalled')).toMatchObject({ detail: m.status_reconnectingDetail })
  })

  it('shows nothing while the catch-up is still inside its show delay', () => {
    expect(resolveStatus(true, 'connected', false, 'pending')).toBeNull()
  })

  it('calls a stalled catch-up not syncing, with the reload, unless offline explains it', () => {
    expect(resolveStatus(true, 'connected', false, 'stalled')).toMatchObject({
      action: 'reload',
      message: m.status_notSyncing,
    })
    expect(resolveStatus(false, 'connecting', false, 'stalled')).toMatchObject({ icon: 'no-signal' })
    expect(resolveStatus(false, 'connected', false, 'catchingUp')).toMatchObject({ icon: 'no-signal' })
  })

  it('says offline in one short line, and the detail adds only what that line leaves out', () => {
    const none = resolveStatus(false, 'connected', false)
    expect(none?.message()).toBe('You’re offline.')
    expect(none?.detail?.()).toBe('Changes are saved on this device and upload later.')
    const four = resolveStatus(false, 'connected', false, 'idle', { count: 4, installed: true })
    expect(four?.message()).toBe('You’re offline. 4 changes saved.')
    expect(four?.detail?.()).toBe('Changes upload once you’re back online.')
    const one = resolveStatus(false, 'connected', false, 'idle', { count: 1, installed: true })
    expect(one?.message()).toBe('You’re offline. 1 change saved.')
    expect(one?.detail?.()).toBe('Changes upload once you’re back online.')
    for (const status of [none, four, one]) expect(status?.detail?.()).not.toMatch(/^You’re offline/)
  })

  it('shortens reconnecting and catching up, and keeps one-line states without a detail', () => {
    const reconnecting = resolveStatus(true, 'connecting', false)
    expect(reconnecting?.message()).toBe('Reconnecting.')
    expect(reconnecting?.detail).toBe(m.status_reconnectingDetail)
    const catchingUp = resolveStatus(true, 'connected', false, 'catchingUp')
    expect(catchingUp?.message()).toBe('Catching up.')
    expect(catchingUp?.detail).toBe(m.status_catchingUpDetail)
    expect(resolveStatus(true, 'connected', false, 'stalled')?.detail).toBeUndefined()
    expect(resolveStatus(true, 'connected', true)?.detail).toBeUndefined()
  })

  it('tells a browser tab with changes queued to come back or install, with Install where offered', () => {
    const tab = resolveStatus(false, 'connected', false, 'idle', { canPrompt: true, count: 2, installed: false })
    expect(tab?.message()).toBe('You’re offline. 2 changes saved.')
    expect(tab?.detail?.()).toBe(
      'Changes upload once you’re back online. Open grnyte again within a week, or install it, so they aren’t lost.',
    )
    expect(tab?.action).toBe('install')
    expect(resolveStatus(false, 'connected', false, 'idle', { count: 2, installed: false })?.action).toBeUndefined()
    expect(resolveStatus(false, 'connected', false, 'idle', { count: 0, installed: false })?.detail?.()).not.toContain(
      'install',
    )
  })
})
