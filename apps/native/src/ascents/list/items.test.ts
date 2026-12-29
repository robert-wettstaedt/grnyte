import { expect, it } from 'vitest'
import type { Ascent } from '../ascent'
import { routeItems } from './items'

const read = (mine: string[], community: string[]) =>
  routeItems(
    mine.map((uuid) => ({ uuid }) as Ascent),
    community.map((uuid) => ({ uuid }) as Ascent),
  ).map((item) =>
    'heading' in item ? item.heading : `${item.key}${item.first ? ' first' : ''}${item.last ? ' last' : ''}`,
  )

it('puts the own ascents first, each section under its heading and with its first and last row marked', () => {
  expect(read(['a'], ['b', 'c'])).toEqual(['Your logbook', 'a first last', 'Community · 2', 'b first', 'c last'])
})

it('leaves out the heading of a section without ascents', () => {
  expect(read([], ['b'])).toEqual(['Community · 1', 'b first last'])
  expect(read(['a'], [])).toEqual(['Your logbook', 'a first last'])
  expect(read([], [])).toEqual([])
})
