import { expect, test, vi } from 'vitest'
import { nativeIcon } from './nativeIcon'
import { nativeIcon as androidIcon } from './nativeIcon.android'

vi.mock('./drawables', () => ({ MD_DRAWABLES: { bookmark: 1, delete: 2 }, MD_FILLED_DRAWABLES: { bookmark: 3 } }))

test('an active state is the filled symbol on both platforms', () => {
  expect([nativeIcon('bookmark'), nativeIcon('bookmark', true)]).toEqual(['bookmark', 'bookmark.fill'])
  expect([androidIcon('bookmark'), androidIcon('bookmark', true)]).toEqual([1, 3])
})

test('a name without an active state keeps its symbol', () => {
  expect(nativeIcon('trash', true)).toBe('trash')
  expect(androidIcon('trash', true)).toBe(2)
})
