import { ICONS, type IconEntry } from '@grnyte/shared/theme/icons'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { expect, test } from 'vitest'
import { generate, pathOf } from './generate'

test('the written files are what the shared list generates', async () => {
  for (const [file, text] of Object.entries(await generate()))
    expect(readFileSync(join(import.meta.dirname, file), 'utf8'), file).toBe(text)
})

test('every Material Symbol has its path and its drawable, also one without an SF Symbol', async () => {
  const { 'drawables.ts': drawables, 'generated.ts': generated } = await generate()
  const paths = generated!.slice(generated!.indexOf('MD_PATHS'), generated!.indexOf('MD_FILLED_PATHS'))
  for (const { md } of Object.values<IconEntry>(ICONS))
    if (md) {
      expect(drawables).toContain(` ${md}: _${md},`)
      expect(paths).toContain(`\n  ${md}:`)
    }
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

test('a filled drawing is another one than its outline: Material offers the same for both of some names', async () => {
  const [, outlines, filled] = (await generate())['generated.ts']!.split(/MD_PATHS|MD_FILLED_PATHS/)
  const drawings = filled!.match(/'M[^']+'/g)!
  expect(drawings).not.toEqual([])
  expect(drawings.filter((drawing) => outlines!.includes(drawing))).toEqual([])
})
