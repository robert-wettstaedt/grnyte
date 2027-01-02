import { expect, test } from 'vitest'
import { countOf } from './count'

test('the number shows only once the whole logbook is there', () => {
  expect(countOf('rows', 200)).toEqual({ value: '200 ascents' })
  expect(countOf('loading', 12)).toEqual({ value: undefined })
})

test('no line waits for a number that cannot come', () => {
  expect(countOf('notDownloaded', 12)).toBeUndefined()
  expect(countOf('failed', 12)).toBeUndefined()
  expect(countOf('empty', 0)).toBeUndefined()
})
