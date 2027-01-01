import type { QueryPhase } from '@grnyte/shared/sync/phase'
import { render } from '@testing-library/svelte'
import { flushSync } from 'svelte'
import { describe, expect, it, vi } from 'vitest'
import FormGateFixture from './FormGateFixture.svelte'
import { waitedRows, type FormWait } from './gate'

vi.mock('$lib/ui/navigation/navigation.svelte', () => ({ back: vi.fn() }))
vi.mock('$lib/ui/context/motion.svelte', () => ({ motion: () => 0, prefersStill: () => true }))
// jsdom has no ResizeObserver; nothing here depends on a measured size.
vi.stubGlobal(
  'ResizeObserver',
  class {
    disconnect() {}
    observe() {}
    unobserve() {}
  },
)

const answered: QueryPhase = { empty: false, kind: 'answered' }

function setup(id: number | undefined) {
  const resource = $state<{ data: undefined | { id: number }; phase: QueryPhase }>({
    data: id == null ? undefined : { id },
    phase: id == null ? { kind: 'loading' } : answered,
  })
  const wait: FormWait = { notFound: 'Not found', resource, whole: false }
  const log: string[] = []
  render(FormGateFixture, { log, wait })
  flushSync()
  const show = (next: number | undefined) => {
    resource.data = next == null ? undefined : { id: next }
    resource.phase = next == null ? { kind: 'loading' } : answered
    flushSync()
  }
  // Another member's save: the same row stays on hand while its query reads again.
  const reload = () => {
    resource.phase = { kind: 'loading' }
    flushSync()
    resource.phase = answered
    flushSync()
  }
  return { log, reload, show }
}

describe('FormGate seeding', () => {
  it('seeds before the children first mount', () => {
    expect(setup(1).log).toEqual(['seed:1', 'mount:1'])
  })

  it('re-seeds a new id without remounting mounted children', () => {
    const { log, show } = setup(1)
    show(2)
    expect(log).toEqual(['seed:1', 'mount:1', 'seed:2'])
  })

  it('does not re-seed the same id after the gate closes and reopens', () => {
    const { log, show } = setup(1)
    show(undefined)
    show(1)
    expect(log).toEqual(['seed:1', 'mount:1', 'mount:1'])
  })

  it('seeds a new id before remounting after the gate closed', () => {
    const { log, show } = setup(undefined)
    show(1)
    show(undefined)
    show(2)
    expect(log).toEqual(['seed:1', 'mount:1', 'seed:2', 'mount:2'])
  })

  it('keeps mounted children while the seeded row reads again', () => {
    const { log, reload } = setup(1)
    reload()
    expect(log).toEqual(['seed:1', 'mount:1'])
  })

  it('keeps the seed of a row made offline when its upload swaps the serial', () => {
    const resource = $state({ data: { id: -5, uuid: 'u5' }, phase: answered })
    const log: string[] = []
    render(FormGateFixture, { log, wait: { notFound: 'Not found', resource, whole: false } })
    flushSync()
    resource.data = { id: 9, uuid: 'u5' }
    flushSync()
    expect(log).toEqual(['seed:-5', 'mount:-5'])
  })

  it('seeds again for every row it is keyed on, not for one that only frames the form', () => {
    const wait = (id: number): FormWait => ({ notFound: '', resource: { data: { id }, phase: answered }, whole: false })

    expect(waitedRows([wait(1), wait(2)])?.key).toBe('1:2')
    expect(waitedRows([wait(1), { ...wait(2), frames: true }])?.key).toBe('1')
  })
})
