import { expect, it } from 'vitest'
import { routesText } from './text'

it('routesText says one route as one', () => {
  expect([routesText(1), routesText(2)]).toEqual(['1 route', '2 routes'])
})
