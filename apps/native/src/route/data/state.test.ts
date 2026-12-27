import { expect, test } from 'vitest'
import { pageState } from './state'

const answered = { answered: true, failed: false }
const waiting = { answered: false, failed: false }
const failed = { answered: false, failed: true }
const page = { offline: false, route: {}, routeRead: answered, synced: true, toposRead: answered }

test('a route shows once its topos are read too, so that nothing moves when they come', () => {
  expect(pageState(page)).toBe('ready')
  expect(pageState({ ...page, toposRead: waiting })).toBe('loading')
})

test('topos that cannot be read do not keep the route away', () => {
  expect(pageState({ ...page, toposRead: failed })).toBe('ready')
})

test('a route that is not there is gone only once the guidebook has arrived', () => {
  const none = { ...page, route: undefined }
  expect(pageState(none)).toBe('notFound')
  expect(pageState({ ...none, synced: false })).toBe('loading')
  expect(pageState({ ...none, offline: true, synced: false })).toBe('notDownloaded')
  expect(pageState({ ...none, routeRead: failed })).toBe('failed')
})
