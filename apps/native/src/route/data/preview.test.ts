import { expect, it } from 'vitest'
import { previewOf } from './preview'

it('shows the latest own ascent and three of the others', () => {
  expect(previewOf({ community: [1, 2, 3, 4], mine: [5, 6] })).toEqual({ community: [1, 2, 3], mine: [5] })
  expect(previewOf({ community: [1], mine: [] })).toEqual({ community: [1], mine: [] })
})
