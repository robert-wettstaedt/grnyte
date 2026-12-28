import { expect, it } from 'vitest'
import { votesOf } from './votesOf'

it('counts one vote per ascent with a grade, tries too', () => {
  const votes = votesOf([{ gradeFk: 7 }, { gradeFk: undefined }, { gradeFk: 7 }, { gradeFk: 0 }])
  expect([...votes]).toEqual([
    [7, 2],
    [0, 1],
  ])
})
