import { ICONS } from '@grnyte/shared/theme/icons'
import { expect, test } from 'vitest'
import source from './icons.ts?raw'

test('each name draws the Lucide icon the shared list gives it', () => {
  const paths = Object.fromEntries(
    [...source.matchAll(/^import (\w+) from '@lucide\/svelte\/icons\/([\w-]+)'$/gm)].map(([, id, path]) => [id, path]),
  )
  const drawn = Object.fromEntries(
    [...source.matchAll(/^ {2}'?([\w-]+)'?: (\w+),$/gm)].map(([, name, id]) => [name, paths[id]]),
  )
  const listed = Object.fromEntries(Object.entries(ICONS).map(([name, entry]) => [name, entry.lucide]))
  expect(drawn).toEqual(listed)
})
