import de from '#messages/de'
import en from '#messages/en'
import { expect, it } from 'vitest'

it('holds the same keys in every locale', () => {
  expect(Object.keys(de)).toEqual(Object.keys(en))
})
