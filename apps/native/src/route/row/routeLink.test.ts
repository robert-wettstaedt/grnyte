import { DASH } from '@grnyte/shared/entities/guidebook/grade/label'
import { expect, it, vi } from 'vitest'
import { routeLink } from './routeLink'

vi.mock('../../ascents/types', () => ({ ASCENT_TYPES: { flash: { went: () => 'Flashed' } } }))
vi.mock('../ratingWords', () => ({
  ratingWords: (rating: number) => (rating ? `${rating} of 3 stars` : 'Not rated yet'),
}))
vi.mock('./RouteMarks', () => ({ RouteMarks: () => null }))

const KARMA = { gradeFk: 21, id: 1, name: 'Karma', rating: 2 }
const options = { gradeOf: () => '8A', onPress: () => undefined }

it('says how it was climbed, its grade and its stars, in this order', () => {
  expect(routeLink(KARMA, { ...options, type: 'flash' }).spoken).toBe('Flashed, 8A, 2 of 3 stars')
})

it('says that a route has no grade, and that nobody rated it', () => {
  expect(routeLink(KARMA, options).spoken).toBe('8A, 2 of 3 stars')
  expect(routeLink({ ...KARMA, gradeFk: undefined }, { ...options, gradeOf: () => DASH }).spoken).toBe(
    'No grade, 2 of 3 stars',
  )
  expect(routeLink({ ...KARMA, rating: 0 }, options).spoken).toBe('8A, Not rated yet')
})

it('says no grade before the grades have arrived', () => {
  expect(routeLink(KARMA, { ...options, gradeOf: () => undefined }).spoken).toBe('2 of 3 stars')
  expect(routeLink({ ...KARMA, gradeFk: undefined }, { ...options, gradeOf: () => undefined }).spoken).toBe(
    '2 of 3 stars',
  )
})

it('waits for a photo only when it is told to', () => {
  expect(routeLink(KARMA, options).photoComing).toBeFalsy()
  expect(routeLink(KARMA, { ...options, photoComing: true }).photoComing).toBe(true)
})
