import { expect, it } from 'vitest'
import { m } from '../../paraglide/messages'
import { personName } from './person'

it('names a person, and says nothing only while the name is on its way', () => {
  expect(personName(5, 'Mara', false)).toBe('Mara')
  expect(personName(5, null, false)).toBe('')
  expect(personName(5, undefined, true)).toBe(m.profile_unknown())
  expect(personName(null, undefined, false)).toBe(m.profile_deleted())
})
