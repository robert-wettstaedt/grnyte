import { expect, test } from 'vitest'
import { detailOf, spokenOf } from './spoken'

test('the second line is the kind and where it lies', () => {
  expect(detailOf({ crumbs: ['North', 'Moss Wall'] }, 'Sector')).toBe('Sector · North › Moss Wall')
  expect(detailOf({}, 'Block')).toBe('Block')
})

test('a reason takes the place of the second line', () => {
  expect(detailOf({ crumbs: ['North'], reason: 'It’s already here' }, 'Sector')).toBe('It’s already here')
})

test('a screen reader hears the name, the kind, where it lies and the reason', () => {
  expect(spokenOf({ crumbs: ['North'], title: 'Moss Wall' }, 'Sector')).toBe('Moss Wall, Sector, North')
  expect(spokenOf({ crumbs: ['North'], reason: 'It’s already here', title: 'Moss Wall' }, 'Sector')).toBe(
    'Moss Wall, Sector, North, It’s already here',
  )
})
