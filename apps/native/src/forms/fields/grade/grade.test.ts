import { expect, test } from 'vitest'
import { FONT_LADDER } from './fixture'
import { gradeMenu } from './grade'

const field = { grades: FONT_LADDER, label: 'Grade', name: 'gradeFk', onChange: () => undefined, scale: 'V' as const }

test('a grade that is the second of its V grade is found in the menu', () => {
  const { index, rungs, shown } = gradeMenu({ ...field, value: 6 })
  expect(shown).toBe('V3')
  expect(rungs[index].id).toBe(6)
})

test('a grade has no place before the grades are loaded, so there is nothing to step through', () => {
  expect(gradeMenu({ ...field, grades: [], value: 6 }).index).toBe(-1)
})

test('only an optional grade can be emptied', () => {
  expect(gradeMenu({ ...field, value: 6 }).options[0].value).not.toBe(-1)
  expect(gradeMenu({ ...field, optional: true, value: 6 }).options[0].value).toBe(-1)
})
