import { afterEach, expect, it } from 'vitest'
import { isOffline, network } from './offline'

afterEach(() => void (network.reachable = true))

it('is offline once an attempt to connect has failed, not before the first one has ended', () => {
  expect(isOffline({ connected: false, downloadError: new Error('no route to host') })).toBe(true)
  expect(isOffline({ connected: false, downloadError: undefined })).toBe(false)
})

it('is not offline while connected, whatever failed before', () => {
  expect(isOffline({ connected: true, downloadError: new Error('an older one') })).toBe(false)
})

it('is offline as soon as the system says there is no internet, before an attempt has failed', () => {
  network.reachable = false
  expect(isOffline({ connected: false, downloadError: undefined })).toBe(true)
})

it('is not offline while connected, whatever the system says', () => {
  network.reachable = false
  expect(isOffline({ connected: true, downloadError: undefined })).toBe(false)
})
