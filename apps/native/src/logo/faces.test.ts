import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { expect, it } from 'vitest'
import { LOGO_FILLS } from '../theme/brandArt'
import { SHAPES } from './faces'

it('holds the paths and fills of the logo file, in its order', () => {
  const svg = readFileSync(join(import.meta.dirname, '../../../web/static/logo.svg'), 'utf8')
  const drawn = [...svg.matchAll(/<path[^>]* d="([^"]+)" fill="([^"]+)"/g)]
  expect(drawn).toHaveLength(6)
  expect(SHAPES).toEqual(drawn.map(([, d]) => d))
  expect(LOGO_FILLS).toEqual(drawn.map(([, , fill]) => fill))
})
