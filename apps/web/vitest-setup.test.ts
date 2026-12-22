import { expect, it } from 'vitest'
import { cancelPendingTimeouts } from './vitest-setup.js'

it('cancels a timeout that is still pending', async () => {
  let fired = false
  setTimeout(() => (fired = true), 0)

  cancelPendingTimeouts()

  await new Promise((resolve) => setTimeout(resolve, 20))
  expect(fired).toBe(false)
})
