import { expect, it } from 'vitest'
import { previewOf } from './page'

it.each([
  ['', ''],
  [' \n\n ', ''],
  ['\nSit start.\n\n \nThe crux\nis long.\n', 'Sit start.\nThe crux\nis long.'],
])('shows %j as %j', (text, shown) => {
  expect(previewOf(text)).toBe(shown)
})
