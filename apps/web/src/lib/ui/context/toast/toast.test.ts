import { m } from '$lib/paraglide/messages'
import { beforeEach, describe, expect, it, vi } from 'vitest'

const reportIfOnline = vi.fn()
vi.mock('$lib/infra/logging/capture/report', () => ({ reportIfOnline }))
let online = true
vi.mock('$lib/ui/connectivity/online.svelte', () => ({ isOnline: () => online }))

const { notifyError, toaster } = await import('./toast')

describe('notifyError', () => {
  beforeEach(() => {
    reportIfOnline.mockClear()
    online = true
  })

  // A fetch that never left the device (a topo upload offline) is the network, not a defect.
  it('says offline for an unauthored failure while offline', () => {
    online = false
    const create = vi.spyOn(toaster, 'create')

    notifyError(new TypeError('Load failed'))

    expect(create).toHaveBeenCalledWith(expect.objectContaining({ title: m.error_offline_title() }))
    create.mockRestore()
  })

  // A device-side failure (a queue write that threw) queued nothing, so it is no "you're offline".
  it('keeps the generic title for a failure that was not the network', () => {
    online = false
    const create = vi.spyOn(toaster, 'create')

    notifyError(new Error('SQLITE_FULL'))

    expect(create).toHaveBeenCalledWith(expect.objectContaining({ title: m.error_generic_title() }))
    create.mockRestore()
  })

  it('keeps a server-authored message while offline', () => {
    online = false
    const create = vi.spyOn(toaster, 'create')

    notifyError({ body: { message: 'error_generic_title' }, status: 400 })

    expect(create).toHaveBeenCalledWith(expect.objectContaining({ title: m.error_generic_title() }))
    create.mockRestore()
  })

  // The failures that reach the reader as "Something went wrong" are the ones nothing else records.
  it.each([
    ['an unauthored error', new TypeError('Registration failed')],
    ['a bare catch', undefined],
    ['a rejection with no body', { status: 500 }],
  ])('reports %s', (_label, cause) => {
    notifyError(cause)

    expect(reportIfOnline).toHaveBeenCalledWith(cause)
  })

  // The app refusing on purpose is not an incident, and logging it would bury the ones above.
  it('does not report a server-authored refusal', () => {
    notifyError({ body: { message: 'region_nameTaken' }, status: 400 })

    expect(reportIfOnline).not.toHaveBeenCalled()
  })
})
