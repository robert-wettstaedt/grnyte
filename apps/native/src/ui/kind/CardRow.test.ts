import type { ReactElement } from 'react'
import { expect, it, vi } from 'vitest'
import { CardRow, type CardLink } from './CardRow'

vi.mock('../../paraglide/messages', () => ({ m: { areas_inArea: ({ name }: { name: string }) => `in ${name}` } }))
vi.mock('../group', () => ({ SEPARATOR: undefined }))
vi.mock('./kind', () => ({ kindOf: () => ({ icon: 'route', word: 'Route' }) }))
vi.mock('./LinkRow', () => ({ LinkRow: () => null }))

/** What the row shows below the name, and what only a screen reader says. */
function lineOf(link: Partial<CardLink>, alike = false) {
  const row = CardRow({
    alike,
    first: true,
    last: true,
    link: { key: 'route-1', kind: 'route', name: 'Karma', onPress: () => undefined, spoken: '8A', ...link },
  }) as ReactElement<{ detail?: null | string; spoken?: string }>
  return [row.props.detail, row.props.spoken]
}

it('shows what it is and where', () => {
  expect(lineOf({ within: 'Moss Wall' })).toEqual(['Route in Moss Wall', '8A'])
})

it('only says it where all rows are alike', () => {
  expect(lineOf({ within: 'Moss Wall' }, true)).toEqual([undefined, 'Route in Moss Wall, 8A'])
})

it('shows and says only the line of the list, where it has one', () => {
  expect(lineOf({ detail: '3 sessions' })).toEqual(['3 sessions', '8A'])
  expect(lineOf({ detail: '3 sessions' }, true)).toEqual(['3 sessions', '8A'])
})

it('keeps a line that loads apart from none', () => {
  expect(lineOf({ detail: null }, true)).toEqual([null, '8A'])
})
