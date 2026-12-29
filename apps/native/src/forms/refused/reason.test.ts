import { expect, it } from 'vitest'
import { reasonOf } from './reason'

const FIELDS = ['notes', 'type']
const message = 'The notes are too long.'

it('marks the field it names, as one the person has read about already', () => {
  expect(reasonOf({ field: 'notes', message }, FIELDS)).toEqual({
    at: { code: 'refused', field: 'notes', known: true, message },
  })
})

it('gives a line for a field the form does not have, and for none', () => {
  expect(reasonOf({ field: 'photos', message }, FIELDS)).toEqual({ line: message })
  expect(reasonOf({ field: null, message }, FIELDS)).toEqual({ line: message })
})

it('puts a message key into words', () => {
  expect(reasonOf({ message: '{"message":"error_server_title"}' }, FIELDS).line).toMatch(/\w+ \w+/)
})

it('says nothing beside a conflict, which has its own line and choices', () => {
  expect(reasonOf({ conflicts: [{ at: null, by: 5, field: 'notes' }], field: 'notes', message }, FIELDS)).toEqual({})
})
