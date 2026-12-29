import { expect, test } from 'vitest'
import { m } from '../../../../paraglide/messages'
import { emptyWord } from './sheet'

test('an empty value is one of two versions in a conflict, and else an invitation to add one', () => {
  expect([emptyWord(true), emptyWord(false), emptyWord()]).toEqual([m.form_none(), m.common_add(), m.common_add()])
})
