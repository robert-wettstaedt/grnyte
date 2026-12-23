import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const installing = { installing: {} } as ServiceWorkerRegistration
const settled = { installing: null } as ServiceWorkerRegistration

function stubWorker(controller: null | object, found?: ServiceWorkerRegistration) {
  vi.stubGlobal('navigator', { serviceWorker: { controller, getRegistration: () => Promise.resolve(found) } })
}

describe('workerStage', () => {
  let stage: typeof import('./workerStage')

  beforeEach(async () => {
    vi.resetModules()
    stage = await import('./workerStage')
  })

  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('is none where the browser has no service workers', () => {
    vi.stubGlobal('navigator', {})

    expect(stage.workerStage()).toBe('none')
  })

  it('is none on a page no worker controls', () => {
    stubWorker(null)

    expect(stage.workerStage()).toBe('none')
  })

  it('is unknown on a controlled page until the registration has been looked up', async () => {
    stubWorker({}, installing)

    stage.trackWorker()
    expect(stage.workerStage()).toBe('unknown')

    await Promise.resolve()
    expect(stage.workerStage()).toBe('updating')
  })

  it('is active on a controlled page with nothing installing', () => {
    stubWorker({})
    stage.setWorkerRegistration(settled)

    expect(stage.workerStage()).toBe('active')
  })

  it('is updating while a controlled page has a worker installing', () => {
    stubWorker({})
    stage.setWorkerRegistration(installing)

    expect(stage.workerStage()).toBe('updating')
  })

  it('is first-install while an uncontrolled page has a worker installing', () => {
    stubWorker(null)
    stage.setWorkerRegistration(installing)

    expect(stage.workerStage()).toBe('first-install')
  })
})
