import { expect, it, vi } from 'vitest'
import { m } from '../paraglide/messages'
import { GAPS } from './gaps'
import { notYet } from './notYet'
import { toaster } from './toast/toaster'

// The app's toaster reads a setting from React Native, which Node cannot load.
vi.mock('./toast/toaster', async () => {
  const { createToaster } = await import('./toast/toast')
  return { toaster: createToaster() }
})

it('says that the screen is not built yet', () => {
  toaster.subscribe(() => {})
  notYet(GAPS[0])
  expect(toaster.visible()).toMatchObject([{ title: m.common_notBuiltYet(), type: 'info' }])
})
