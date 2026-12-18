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
    expect(resolveStatus(false, 'connected', true)).toMatchObject({ message: m.status_offline })
    expect(resolveStatus(true, 'connecting', true)).toMatchObject({ message: m.status_reconnecting })
  })

  it('says catching up after a stale return, unless the sync has not reconnected for the hold', () => {
    expect(resolveStatus(true, 'connected', true, 'catchingUp')).toMatchObject({ message: m.status_catchingUp })
    expect(resolveStatus(true, 'connecting', false, 'catchingUp')).toMatchObject({ message: m.status_reconnecting })
    expect(resolveStatus(true, 'connecting', false, 'stalled')).toMatchObject({ message: m.status_reconnecting })
  })

  it('shows nothing while the catch-up is still inside its show delay', () => {
    expect(resolveStatus(true, 'connected', false, 'pending')).toBeNull()
  })

  it('calls a stalled catch-up not syncing, with the reload, unless offline explains it', () => {
    expect(resolveStatus(true, 'connected', false, 'stalled')).toMatchObject({
      action: 'reload',
      message: m.status_notSyncing,
    })
    expect(resolveStatus(false, 'connecting', false, 'stalled')).toMatchObject({ message: m.status_offline })
    expect(resolveStatus(false, 'connected', false, 'catchingUp')).toMatchObject({ message: m.status_offline })
  })
})
