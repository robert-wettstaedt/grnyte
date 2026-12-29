import { expect, test } from 'vitest'
import { compiled, symbolOf } from './symbol'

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

test('only a resource name is a drawable the build compiled in', () => {
  expect(compiled('_expo_materialsymbols_icons_star')).toBe(true)
  // Metro, an over-the-air update, and one whose file is not on the phone.
  expect(compiled('http://localhost:8081/assets/star.xml?platform=android&hash=1')).toBe(false)
  expect(compiled('file:///data/user/0/app/files/.expo-internal/1.xml')).toBe(false)
  expect(compiled('')).toBe(false)
})
