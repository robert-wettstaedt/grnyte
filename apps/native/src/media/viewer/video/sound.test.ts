import { expect, it } from 'vitest'
import { setSound, soundOn } from './sound'

it('is off until someone chooses, and then holds the choice', () => {
  expect(soundOn()).toBe(false)
  setSound(true)
  expect(soundOn()).toBe(true)
  setSound(false)
  expect(soundOn()).toBe(false)
})
