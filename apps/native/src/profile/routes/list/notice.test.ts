import { expect, it, vi } from 'vitest'
import { listNotice } from './notice'

vi.mock('../../../paraglide/messages', () => ({
  m: {
    common_retry: () => 'Retry',
    error_generic_body: () => 'Something went wrong.',
    error_generic_title: () => 'Error',
    error_notDownloaded_body: () => 'Connect once.',
    error_notDownloaded_title: () => 'Not downloaded',
  },
}))

const empty = { description: 'Mark a route.', icon: 'heart' as const, title: 'No favorite routes' }
const onRetry = vi.fn()
const notice = (
  state: Parameters<typeof listNotice>[0]['state'],
  rows: Parameters<typeof listNotice>[0]['rows'],
  rowsFailed = false,
) => listNotice({ empty, onRetry, rows, rowsFailed, state })

it('leaves the rows and the placeholders alone', () => {
  expect(notice('rows', 'rows')).toBeUndefined()
  expect(notice('rows', 'loading')).toBeUndefined()
  expect(notice('loading', 'empty')).toBeUndefined()
})

it('says in the words of the list that it has no routes', () => {
  expect(notice('empty', 'empty')).toEqual(empty)
})

it('says that the list never arrived, or offers to read it again', () => {
  expect(notice('notDownloaded', 'empty')?.title).toBe('Not downloaded')
  const failed = notice('failed', 'empty')
  expect(failed?.title).toBe('Error')
  failed?.action?.onPress()
  expect(onRetry).toHaveBeenCalledOnce()
})

it('does not leave placeholders for rows that cannot be read', () => {
  expect(notice('rows', 'failed')?.title).toBe('Error')
  expect(notice('rows', 'notDownloaded')?.title).toBe('Not downloaded')
})

it('offers to read again when the read fails while older rows still show', () => {
  expect(notice('rows', 'rows', true)?.title).toBe('Error')
  expect(notice('loading', 'rows', true)).toBeUndefined()
})
