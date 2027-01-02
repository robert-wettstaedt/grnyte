import { expect, it, vi } from 'vitest'
import { noticeOf } from './notice'

const notice = (
  state: Parameters<typeof noticeOf>[0],
  onExplore: (() => void) | undefined = vi.fn(),
  onRetry = vi.fn(),
) => noticeOf(state, { onExplore, onRetry })

it('stays away while there are rows or may be', () => {
  expect(notice('rows')).toBeUndefined()
  expect(notice('loading')).toBeUndefined()
})

it('invites who has logged nothing to look for a route', () => {
  const onExplore = vi.fn()
  const empty = notice('empty', onExplore)
  expect(empty).toMatchObject({ action: { label: 'Explore' }, title: 'Log your first ascent' })
  empty?.action?.onPress()
  expect(onExplore).toHaveBeenCalledOnce()
})

it('says that the ascents are missing, and offers to try again only after a failure', () => {
  expect(notice('notDownloaded')?.action).toBeUndefined()
  expect(notice('notDownloaded')?.icon).toBe('no-signal')
  const onRetry = vi.fn()
  const failed = notice('failed', undefined, onRetry)
  expect(failed?.title).toBe('Recent sessions didn’t load')
  failed?.action?.onPress()
  expect(onRetry).toHaveBeenCalledOnce()
})

it('says of another climber only that nothing is logged', () => {
  expect(noticeOf('empty', { onRetry: vi.fn() })).toEqual({ description: 'No climbs logged yet', icon: 'mountain' })
})
