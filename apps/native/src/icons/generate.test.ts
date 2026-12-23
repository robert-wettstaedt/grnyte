import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { expect, test } from 'vitest'
import { generate, pathOf } from './generate'

test('the written files are what the shared list generates', async () => {
  for (const [file, text] of Object.entries(await generate()))
    expect(readFileSync(join(import.meta.dirname, file), 'utf8'), file).toBe(text)
})

test('a drawable gives its one path', () => {
  expect(pathOf('<vector><path android:fillColor="@android:color/white" android:pathData="M0,0L1,1Z"/></vector>')).toBe(
    'M0,0L1,1Z',
  )
})

test('a drawable with two paths is refused, since one fill draws it', () => {
  const path = '<path android:pathData="M0,0Z"/>'
  expect(() => pathOf(`<vector>${path}${path}</vector>`)).toThrow('one path')
})
