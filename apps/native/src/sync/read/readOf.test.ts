import { expect, it } from 'vitest'
import { readOf } from './readOf'

const error = new Error('no such table')

it('has not answered while the first read runs', () => {
  expect(readOf({ error: undefined, fetchReason: 'initial', isLoading: true })).toEqual({
    answered: false,
    failed: false,
  })
})

it('does not count the older answer or error of a query that has changed', () => {
  expect(readOf({ error: undefined, fetchReason: 'settings-changed', isLoading: false }).answered).toBe(false)
  expect(readOf({ error, fetchReason: 'settings-changed', isLoading: false }).failed).toBe(false)
})

it('keeps an answer while a changed table is read again', () => {
  expect(readOf({ error: undefined, fetchReason: 'tables-changed', isLoading: false }).answered).toBe(true)
})

it('has failed or answered, never both', () => {
  expect(readOf({ error, fetchReason: undefined, isLoading: false })).toEqual({ answered: false, failed: true })
  expect(readOf({ error: undefined, fetchReason: undefined, isLoading: false })).toEqual({
    answered: true,
    failed: false,
  })
})
