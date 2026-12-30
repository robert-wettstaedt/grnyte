import { expect, it, vi } from 'vitest'
import { confirm, questions } from './confirm'

const dismiss = vi.hoisted(() => vi.fn())
vi.mock('react-native', () => ({ Keyboard: { dismiss } }))
vi.mock('../../feedback/haptics', () => ({ confirmed: vi.fn() }))

it('closes the keyboard before it asks', () => {
  const openAtDismiss: unknown[] = []
  dismiss.mockImplementation(() => void openAtDismiss.push(questions.open()))
  questions.subscribe(() => {})
  void confirm({ action: 'Discard', title: 'Discard changes?' })
  expect(openAtDismiss).toEqual([undefined])
  expect(questions.open()).toBeDefined()
})
