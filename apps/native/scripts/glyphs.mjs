// Writes `assets/glyphs.json`: the map's name font as MapLibre glyph ranges, base64 by range. Run by hand after a
// font change: `node scripts/glyphs.mjs` from `apps/native`.
import { allBmpRanges, generateGlyphPbfFiles } from 'maplibre-font-maker-node'
import { readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import path from 'node:path'

const WEIGHT = '600-normal'
const folder = path.join(
  path.dirname(createRequire(import.meta.url).resolve('@fontsource/roboto/package.json')),
  'files',
)
// One file per script: Latin, Greek, Cyrillic and the rest.
const fonts = readdirSync(folder)
  .filter((file) => file.endsWith(`-${WEIGHT}.woff2`))
  .map((file) => ({ bytes: readFileSync(path.join(folder, file)), name: file }))

const ranges = allBmpRanges()
const files = await generateGlyphPbfFiles({ fonts, fontstack: 'name', ranges })

const glyphs = {}
for (const { bytes, filename } of files) {
  const range = path.basename(filename, '.pbf')
  // An empty range is a few bytes of header; the app writes those itself.
  if (bytes.length > 64) glyphs[range] = Buffer.from(bytes).toString('base64')
}
writeFileSync(new URL('../assets/glyphs.json', import.meta.url), JSON.stringify(glyphs))
console.log(`${Object.keys(glyphs).length} ranges from ${fonts.length} font files`)
