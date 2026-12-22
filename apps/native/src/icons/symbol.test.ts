import { expect, test } from 'vitest'
import { symbolOf } from './symbol'

test('each platform draws its own symbol', () => {
  expect(symbolOf('bookmark', false, 'ios')).toEqual({ sf: 'bookmark' })
  expect(symbolOf('trash', false, 'android')).toEqual({ md: 'delete' })
})

test('an active state is the filled variant of the SF Symbol', () => {
  expect(symbolOf('bookmark', true, 'ios')).toEqual({ sf: 'bookmark.fill' })
})

test('a name with a symbol on one platform only falls back on the other', () => {
  expect(symbolOf('grip-vertical', false, 'android')).toEqual({ md: 'drag_indicator' })
  expect(symbolOf('grip-vertical', false, 'ios')).toBeUndefined()
})

test('a name without symbols falls back everywhere, as does any other platform', () => {
  expect(symbolOf('pickaxe', false, 'ios')).toBeUndefined()
  expect(symbolOf('pickaxe', false, 'android')).toBeUndefined()
  expect(symbolOf('bookmark', false, 'web')).toBeUndefined()
})
