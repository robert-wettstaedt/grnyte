import { editedWords } from '#queue/queue'
import { expect, it } from 'vitest'

it('gives back the name and description an edit changed, and nothing for an edit of neither', () => {
  expect(editedWords({ description: 'Low start', name: 'Kante', was: { description: '', name: 'K' } })).toBe(
    'Kante\n\nLow start',
  )
  expect(editedWords({ description: 'Low start', name: 'Kante', was: { description: '' } })).toBe('Low start')
  expect(editedWords({ description: 'Low start', name: 'Kante', was: { gradeFk: 10 } })).toBeUndefined()
})
