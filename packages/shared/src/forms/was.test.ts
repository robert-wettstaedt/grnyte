import { wasOf } from '#forms/was'
import { expect, it } from 'vitest'

const seed = { description: 'Shady.', name: 'Wolfsschlucht' }

it('names only the fields that changed, with the value the form opened with', () => {
  expect(wasOf(seed, { ...seed, name: 'Bärenschlucht' }, ['description', 'name'])).toEqual({ name: 'Wolfsschlucht' })
  expect(wasOf(seed, { ...seed }, ['description', 'name'])).toEqual({})
})

it('takes nothing for an empty text, and spaces around a text for no change', () => {
  expect(wasOf({ description: null }, { description: '' }, ['description'])).toEqual({})
  expect(wasOf(seed, { description: 'Shady.\n', name: ' Wolfsschlucht' }, ['description', 'name'])).toEqual({})
  expect(wasOf(seed, { ...seed, description: '' }, ['description'])).toEqual({ description: 'Shady.' })
})
