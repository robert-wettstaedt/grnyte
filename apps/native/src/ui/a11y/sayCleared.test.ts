import { AccessibilityInfo } from 'react-native'
import { expect, it, vi } from 'vitest'
import { sayCleared } from './sayCleared'

vi.mock('react-native', () => ({ AccessibilityInfo: { announceForAccessibilityWithOptions: vi.fn() } }))

it('names what is empty now, after what the system says first', () => {
  sayCleared('Tags')
  expect(AccessibilityInfo.announceForAccessibilityWithOptions).toHaveBeenCalledWith('Tags, None', { queue: true })
})
