import { expect, it, vi } from 'vitest'
import { listLinks } from './links'

vi.mock('react-native', () => ({ StyleSheet: { create: (styles: unknown) => styles }, View: () => null }))
vi.mock('../../../ascents/types', () => ({ ASCENT_TYPES: {} }))
vi.mock('../../../route/ratingWords', () => ({ ratingWords: () => '' }))
vi.mock('../../../route/row/RouteMarks', () => ({ RouteMarks: () => null }))

const row = (id: number, name: string) => ({ gradeFk: 21, id, name, places: ['Quarry'], rating: 2, topo: null })
const options = { gradeOf: () => '8A', onOpen: () => undefined }

it('gives one link per route, in the order of the list', () => {
  const links = listLinks([7, 3, 9], [row(3, 'Slab'), row(9, 'Riss'), row(7, 'Karma')], options)
  expect(links.map(({ name }) => name)).toEqual(['Karma', 'Slab', 'Riss'])
  expect(links[0].detail).toBe('Quarry')
})

it('keeps the place of a route that is not read yet, under the key its row will have', () => {
  const [waiting, read] = listLinks([7, 3], [row(3, 'Slab')], options)
  expect(waiting).toMatchObject({ detail: null, key: 'route-7', name: undefined })
  expect(read.key).toBe('route-3')
  expect(listLinks([7], [row(7, 'Karma')], options)[0].key).toBe(waiting.key)
})
