import { expect, it } from 'vitest'
import { toActor, toAuthor } from './displayName'

it('names an author who deleted their account, with no id to link to', () => {
  expect(toAuthor(null, undefined)).toEqual({ id: null, name: 'Deleted user' })
})

it('stays empty while a live author has not synced, which is what the loading avatar reads', () => {
  expect(toAuthor(4, undefined)).toEqual({ id: 4, name: '' })
})

it('uses the username once the author row is here', () => {
  expect(toAuthor(4, 'ada')).toEqual({ id: 4, name: 'ada' })
})

it('credits an actor the device will never hold as "Someone", with no id to link to', () => {
  expect(toActor(4, undefined, true)).toEqual({ id: null, name: 'Someone' })
})

it('keeps an actor pulsing until the device has synced its user rows', () => {
  expect(toActor(4, undefined)).toEqual({ id: 4, name: '' })
  expect(toActor(4, 'ada', true)).toEqual({ id: 4, name: 'ada' })
  expect(toActor(null, undefined, true)).toEqual({ id: null, name: 'Deleted user' })
})
