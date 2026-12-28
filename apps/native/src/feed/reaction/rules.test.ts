import { describe, expect, it } from 'vitest'
import { chosen, peopleOf, takesLast } from './rules'

const chip = (emoji: string, mine = false) => ({ count: 1, emoji, mine, names: ['Ada'] })

describe('chosen', () => {
  it('gives the tapped emoji, alone or beside what others gave', () => {
    expect(chosen([], '🔥')).toBe('🔥')
    expect(chosen([chip('🔥')], '🔥')).toBe('🔥')
  })

  it('replaces the own one', () => {
    expect(chosen([chip('👍', true), chip('🔥')], '🔥')).toBe('🔥')
  })

  it('takes the own one back', () => {
    expect(chosen([chip('👍'), chip('🔥', true)], '🔥')).toBeUndefined()
  })
})

describe('takesLast', () => {
  it('holds for the own one alone', () => {
    expect(takesLast([chip('🔥', true)], '🔥')).toBe(true)
  })

  it('does not hold while a reaction of somebody else stays', () => {
    expect(takesLast([chip('👍'), chip('🔥', true)], '🔥')).toBe(false)
    expect(takesLast([{ ...chip('🔥', true), count: 2 }], '🔥')).toBe(false)
  })

  it('does not hold when the own one is replaced', () => {
    expect(takesLast([chip('🔥', true)], '👍')).toBe(false)
  })

  it('holds for two own ones, each given to another event of a row', () => {
    const two = [chip('🔥', true), chip('💪', true)]
    expect(takesLast(two, '💪')).toBe(true)
    expect(takesLast(two, '👍')).toBe(false)
    expect(takesLast([two[0], { ...two[1], count: 2 }], '🔥')).toBe(false)
  })
})

it('lists everybody once, each with their emoji, in the order of the chips', () => {
  expect(
    peopleOf([
      { emoji: '🔥', names: ['Mira', ''] },
      { emoji: '💪', names: ['Ada'] },
    ]),
  ).toEqual([
    { emoji: '🔥', name: 'Mira' },
    { emoji: '🔥', name: '' },
    { emoji: '💪', name: 'Ada' },
  ])
})
