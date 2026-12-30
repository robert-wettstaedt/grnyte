// @vitest-environment jsdom
import { beforeEach, expect, it, vi } from 'vitest'
import { draw } from '../tapped/sheet/hook.harness'
import { useOpenStep } from './useOpenStep'

const calls = vi.hoisted((): string[] => [])
vi.mock('react-native', () => ({ Keyboard: { dismiss: () => calls.push('dismiss') } }))
vi.mock('expo-router', () => ({ useRouter: () => ({ navigate: (page: string) => calls.push(page) }) }))

beforeEach(() => vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true))

it('closes the keyboard before it opens the page', () => {
  let step!: ReturnType<typeof useOpenStep>
  draw(() => {
    step = useOpenStep()
  })
  step.open('/routes/1/edit/tags')
  expect(calls).toEqual(['dismiss', '/routes/1/edit/tags'])
})
