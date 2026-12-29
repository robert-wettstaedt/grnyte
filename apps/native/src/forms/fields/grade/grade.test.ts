import { expect, test } from 'vitest'
import { FONT_LADDER } from './fixture'
import { gradeMenu } from './grade'

const field = { grades: FONT_LADDER, label: 'Grade', name: 'gradeFk', onChange: () => undefined, scale: 'V' as const }

test('a grade that is the second of its V grade is found in the menu', () => {
  const { index, options, shown } = gradeMenu({ ...field, value: 6 })
  expect(shown).toBe('V3')
  expect(options[index].value).toBe(6)
})

test('a grade has no place before the grades are loaded, so its chip stays empty', () => {
  expect(gradeMenu({ ...field, grades: [], value: 6 }).index).toBe(-1)
})
