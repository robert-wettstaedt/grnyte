import { expect, test } from 'vitest'
import { thingTarget } from './target'

test('the thing opens on the map or on its page', () => {
  expect(thingTarget({ id: '1', type: 'area' })).toEqual({ place: 'area-1' })
  expect(thingTarget({ id: '2', type: 'block' })).toEqual({ place: 'block-2' })
  expect(thingTarget({ id: '3', type: 'route' })).toEqual({ page: '/routes/3' })
  expect(thingTarget({ id: '4', type: 'ascent' })).toEqual({ page: '/ascents/4' })
})
