import '$lib/components/forms/core/screen.fixture'
import { render, screen } from '@testing-library/svelte'
import { expect, it, vi } from 'vitest'
import EventMeta from './EventMeta.svelte'

// The log has not answered yet: a page without a queued edit shows no line until it does.
vi.mock('$lib/entities/feed/event/model/resources.svelte', () => ({
  eventList: () => ({ data: [], phase: { kind: 'loading' } }),
}))
vi.mock('$lib/entities/membership/user/model/resources.svelte', () => ({ usersByIds: () => ({ data: [] }) }))
vi.mock('$lib/ui/connectivity/pill.svelte', async (importOriginal) => ({
  ...(await importOriginal<typeof import('$lib/ui/connectivity/pill.svelte')>()),
  quietly: <T>(make: () => T) => make(),
}))

const props = { createdAt: new Date('2026-11-01'), createdBy: 1, scopeId: '4', scopeType: 'route' as const }

it('says the record is not uploaded yet in place of its last-edited time while an edit is queued', () => {
  render(EventMeta, { ...props, pending: true })

  expect(screen.getByText('Not uploaded yet')).toBeTruthy()
})

it('says nothing of uploading without a queued edit', () => {
  render(EventMeta, props)

  expect(screen.queryByText('Not uploaded yet')).toBeNull()
})
