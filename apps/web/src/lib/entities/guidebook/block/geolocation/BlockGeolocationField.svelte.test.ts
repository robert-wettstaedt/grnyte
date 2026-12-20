import { render } from '@testing-library/svelte'
import { flushSync, tick } from 'svelte'
import { expect, it, vi } from 'vitest'
import BlockGeolocationFieldFixture from './BlockGeolocationFieldFixture.svelte'

// OpenLayers needs a canvas jsdom does not have; the switch is what is under test.
vi.mock('$lib/map/base/Map.svelte', () => ({ default: () => {} }))
vi.mock('$lib/ui/context/motion.svelte', () => ({ motion: () => 0, prefersStill: () => true }))
vi.mock('$lib/ui/context/global.svelte', () => ({ getGlobalState: () => ({ user: { id: 7 } }) }))
vi.mock('$lib/entities/membership/user/model/resources.svelte', () => ({
  userById: () => ({ data: undefined, phase: { kind: 'answered' } }),
}))

it('still reports the reader turning it off', async () => {
  const changes: boolean[] = []
  const { container } = render(BlockGeolocationFieldFixture, { changes })

  container.querySelector<HTMLInputElement>('input[type="checkbox"]')!.click()
  flushSync()
  await tick()

  expect(changes).toEqual([false])
})
