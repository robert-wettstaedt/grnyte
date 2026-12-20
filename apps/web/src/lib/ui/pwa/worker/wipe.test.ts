import { recordView, VIEWED_KEY } from '$lib/components/display/entity/EntitySearch/recent.svelte'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { markSynced, trackSyncFor } from '../../connectivity/sync.svelte'
import { loadHistory, saveHistory } from '../../navigation/search/searchHistory'
import { wipeDeviceData } from './wipe'
import { dropZeroStorage } from './zeroStorage'

vi.mock('$env/static/public', async (original) => ({
  ...(await original<object>()),
  PUBLIC_SUPABASE_URL: 'http://auth.grnyte.test',
}))
vi.mock('./zeroStorage', () => ({ dropZeroStorage: vi.fn(async () => 'done') }))

describe('wipeDeviceData', () => {
  beforeEach(() => {
    localStorage.clear()
    vi.mocked(dropZeroStorage).mockClear()
  })

  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('drops the replica, the image cache, the sync stamps and the search history', async () => {
    const del = vi.fn(async () => true)
    vi.stubGlobal('caches', { delete: del })
    trackSyncFor('u1')
    markSynced('reference')
    saveHistory(['sun'])
    recordView({ id: 69, type: 'blocks' })

    await wipeDeviceData()

    expect(dropZeroStorage).toHaveBeenCalledOnce()
    expect(del).toHaveBeenCalledWith('images')
    expect(localStorage.getItem(VIEWED_KEY)).toBeNull()
    expect(loadHistory()).toEqual([])
    expect(
      Object.keys(localStorage).filter((name) => name.includes('SyncedAt') || name.includes('lastSyncedAt')),
    ).toEqual([])
  })

  it('still wipes the rest when a step fails or Cache Storage is missing', async () => {
    vi.stubGlobal('caches', undefined)
    vi.mocked(dropZeroStorage).mockResolvedValueOnce('blocked')
    saveHistory(['sun'])

    await expect(wipeDeviceData()).resolves.toBeUndefined()
    expect(loadHistory()).toEqual([])
  })
})

describe('tellOtherTabsSignedOut', () => {
  it("reaches another tab's auth client as a sign-out", async () => {
    const { PUBLIC_SUPABASE_URL } = await import('$env/static/public')
    const { createClient } = await import('@supabase/supabase-js')
    // Another tab: an auth client of its own, on the same storage key, listening as the (app) layout does.
    const other = createClient(PUBLIC_SUPABASE_URL, 'publishable', {
      auth: { autoRefreshToken: false, detectSessionInUrl: false },
    })
    const events: string[] = []
    const { data } = other.auth.onAuthStateChange((event) => void events.push(event))
    await vi.waitFor(() => expect(events).toContain('INITIAL_SESSION'))

    const { tellOtherTabsSignedOut } = await import('./wipe')
    tellOtherTabsSignedOut()

    await vi.waitFor(() => expect(events).toContain('SIGNED_OUT'))
    data.subscription.unsubscribe()
  })
})
