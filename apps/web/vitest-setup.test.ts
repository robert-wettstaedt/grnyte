import { expect, it } from 'vitest'
import { cancelPendingTimeouts, endFile } from './vitest-setup.js'

it('cancels a timeout that is still pending', async () => {
  let fired = false
  setTimeout(() => (fired = true), 0)

  cancelPendingTimeouts()

  await new Promise((resolve) => setTimeout(resolve, 20))
  expect(fired).toBe(false)
})

it('waits for an import nobody awaits', async () => {
  let loaded = false
  void import('$lib/components/overlay/Modal/layout/depth').then(() => (loaded = true))

  await endFile()

  expect(loaded).toBe(true)
})
