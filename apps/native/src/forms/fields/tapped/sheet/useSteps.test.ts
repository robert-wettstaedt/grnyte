// @vitest-environment jsdom
import { act } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { FONT_LADDER } from '../../grade/fixture'
import { gradeSteps, type GradeFieldProps } from '../../grade/grade'
import { draw } from './hook.harness'
import { useSteps } from './useSteps'

/** A grade in a form that holds it. Each press is drawn before the next one, unless they are `fast`. */
function grade(first: number | undefined, props: Partial<Pick<GradeFieldProps, 'grades' | 'scale' | 'start'>> = {}) {
  let value = first
  let steps!: ReturnType<typeof useSteps>
  const onChange = (id: number | undefined) => void (value = id)
  const render = draw(() => {
    const field = { grades: FONT_LADDER, label: 'Grade', name: 'gradeFk', scale: 'FB' as const, ...props }
    steps = useSteps(gradeSteps({ ...field, onChange, value }))
  })
  return {
    ends: () => [steps.atMin, steps.atMax],
    fast: (...presses: (-1 | 1)[]) => {
      act(() => presses.forEach((by) => steps.press(by)))
      return value
    },
    press: (...presses: (-1 | 1)[]) =>
      presses.map((by) => {
        act(() => steps.press(by))
        render()
        return value
      }),
  }
}

describe('useSteps', () => {
  beforeEach(() => vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true))
  afterEach(() => vi.unstubAllGlobals())

  it('gives the grade beside the chosen one', () => {
    expect(grade(12).press(1, 1, -1)).toEqual([13, 14, 13])
  })

  it('gives an empty grade its start first, and goes on from there', () => {
    expect(grade(undefined, { start: 17 }).press(1, 1)).toEqual([17, 18])
    expect(grade(undefined, { start: 17 }).press(-1, -1)).toEqual([17, 16])
    expect(grade(undefined, { start: 17 }).press(1, -1)).toEqual([17, 16])
  })

  it('starts in the middle without a start', () => {
    expect(grade(undefined).press(1)).toEqual([12])
  })

  it('finds a start that is the second of its V grade', () => {
    expect(grade(undefined, { scale: 'V', start: 6 }).press(1)).toEqual([6])
  })

  it('counts two presses before the first is drawn', () => {
    expect(grade(12).fast(1, 1)).toBe(14)
    expect(grade(undefined, { start: 17 }).fast(1, 1)).toBe(18)
  })

  it('stops at the ends, but an empty grade can start at one', () => {
    const [easiest, hardest] = [FONT_LADDER[0].id, FONT_LADDER[FONT_LADDER.length - 1].id]
    expect([grade(easiest).ends(), grade(hardest).ends()]).toEqual([
      [true, false],
      [false, true],
    ])
    expect(grade(undefined, { start: easiest }).ends()).toEqual([false, false])
  })

  it('cannot be pressed before the grades are loaded', () => {
    expect(grade(undefined, { grades: [] }).ends()).toEqual([true, true])
  })
})
