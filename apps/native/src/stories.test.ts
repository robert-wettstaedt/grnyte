import { existsSync, readdirSync } from 'node:fs'
import { join, sep } from 'node:path'
import { expect, test } from 'vitest'

test('every component outside src/app and src/temp has a story beside it', () => {
  const src = import.meta.dirname
  const missing = (readdirSync(src, { recursive: true }) as string[]).filter(
    (file) =>
      !['app', 'temp'].includes(file.split(sep)[0]) &&
      /(^|[\\/])[A-Z][^\\/.]*\.tsx$/.test(file) &&
      !existsSync(join(src, file.replace(/\.tsx$/, '.stories.tsx'))),
  )
  expect(missing).toEqual([])
})
