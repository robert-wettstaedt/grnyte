import { existsSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { expect, test } from 'vitest'

test('a platform variant ends like its shared file: Metro takes any `.ts` before it looks for a `.tsx`', () => {
  const files = readdirSync(import.meta.dirname, { recursive: true }) as string[]
  const hidden = files.filter((file) => {
    const [, base] = /^(.*)\.(?:android|ios)\.tsx$/.exec(file) ?? []
    return base != null && existsSync(join(import.meta.dirname, `${base}.ts`))
  })
  expect(hidden).toEqual([])
})
