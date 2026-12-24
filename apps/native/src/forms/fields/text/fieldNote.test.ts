import { expect, test } from 'vitest'
import { fieldNote } from './fieldNote'

const refusal = { code: 'auth_passwordTooShort', field: 'password' } as const
const field = { asked: false, hint: 'Your name.', name: 'username', value: '' }

test('a refusal shows at the field it names, in place of the hint', () => {
  const { failed, note } = fieldNote({ ...field, name: 'password', refusal, refusedValue: 'short', value: 'short' })
  expect(failed).toBe(true)
  expect(note).toBe('Use at least 8 characters.')
})

test('a refusal is gone once the text it was about is changed', () => {
  const changed = { ...field, name: 'password', refusal, refusedValue: 'short', value: 'shorter' }
  expect(fieldNote(changed)).toEqual({ failed: false, note: 'Your name.' })
})

test('another field keeps its hint', () => {
  expect(fieldNote({ ...field, refusal, refusedValue: '' })).toEqual({ failed: false, note: 'Your name.' })
})

test('an optional field says so below, before its hint and until something is wrong with it', () => {
  const optional = { ...field, optional: true }
  expect(fieldNote(optional)).toEqual({ failed: false, note: 'Optional. Your name.' })
  expect(fieldNote({ ...optional, hint: undefined })).toEqual({ failed: false, note: 'Optional' })
  expect(fieldNote({ ...optional, name: 'password', refusal, refusedValue: '' }).note).toBe(
    'Use at least 8 characters.',
  )
})

test('once asked for, an empty required field says it is required until it is filled', () => {
  const asked = { ...field, asked: true }
  expect(fieldNote({ ...asked, value: ' ' })).toEqual({ failed: true, note: 'This field is required' })
  expect(fieldNote({ ...asked, value: 'N' }).failed).toBe(false)
  expect(fieldNote({ ...asked, optional: true }).failed).toBe(false)
})

const short = (value: string) => (value.length < 8 ? { code: 'auth_passwordTooShort' } : undefined)
const leftWith = { ...field, check: short, hint: undefined, left: 'short', name: 'password', value: 'short' }

test('a broken rule shows once the field is left, and goes when the text changes', () => {
  expect(fieldNote(leftWith)).toEqual({ failed: true, note: 'Use at least 8 characters.' })
  expect(fieldNote({ ...leftWith, value: 'shorter' })).toEqual({ failed: false, note: undefined })
  expect(fieldNote({ ...leftWith, left: undefined }).failed).toBe(false)
})

test('a field left empty breaks no rule', () => {
  expect(fieldNote({ ...leftWith, left: '', value: '' }).failed).toBe(false)
})

test("the server's refusal stands before the rule", () => {
  const taken = { code: 'auth_usernameInvalid', field: 'password' }
  expect(fieldNote({ ...leftWith, refusal: taken, refusedValue: 'short' }).note).toBe(
    'Use letters, numbers, dashes and underscores. Start with a letter or number',
  )
})
