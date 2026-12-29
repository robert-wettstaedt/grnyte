import { expect, it, vi } from 'vitest'
import { cardLink } from './cardLink'

vi.mock('../../ascents/types', () => ({ ASCENT_TYPES: { flash: { went: () => 'Flashed' } } }))
vi.mock('../../route/ratingWords', () => ({ ratingWords: (rating: number) => `${rating} stars` }))
vi.mock('../../route/row/RouteMarks', () => ({ RouteMarks: () => null }))

const KARMA = { gradeFk: 21, id: 7, name: 'Karma', places: ['Quarry', 'Moss Wall'], rating: 2, topo: null }
const options = { gradeOf: () => '8A', onOpen: () => undefined }

it('says where the route lies, or what the list says about it', () => {
  expect(cardLink(KARMA, options).detail).toBe('Quarry, Moss Wall')
  expect(cardLink(KARMA, { ...options, detailOf: () => '3 sessions' }).detail).toBe('3 sessions')
})

it('waits for the place while its block is not on the device', () => {
  expect(cardLink({ ...KARMA, places: [] }, options).detail).toBeNull()
})

it('waits for a photo that may still come, not for one of a route nobody drew', () => {
  expect(cardLink({ ...KARMA, topo: undefined }, options).photoComing).toBe(true)
  expect(cardLink(KARMA, options).photoComing).toBe(false)
})

it('says how the climber did on this route, and opens it', () => {
  const onOpen = vi.fn()
  const link = cardLink({ ...KARMA, rating: undefined }, { ...options, onOpen, types: new Map([[7, 'flash']]) })
  expect(link.spoken).toBe('Flashed, 8A, 0 stars')
  link.onPress()
  expect(onOpen).toHaveBeenCalledWith(7)
})
