import { expect, it } from 'vitest'
import { isOffline } from './offline'

it('is offline once an attempt to connect has failed, not before the first one has ended', () => {
  expect(isOffline({ connected: false, downloadError: new Error('no route to host') })).toBe(true)
  expect(isOffline({ connected: false, downloadError: undefined })).toBe(false)
})

it('is not offline while connected, whatever failed before', () => {
  expect(isOffline({ connected: true, downloadError: new Error('an older one') })).toBe(false)
})
