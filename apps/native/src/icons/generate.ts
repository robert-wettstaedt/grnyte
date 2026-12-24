import { ICONS, type IconEntry } from '@grnyte/shared/theme/icons'
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { dirname, join } from 'node:path'
import { format, resolveConfig } from 'prettier'

const HEADER = '// Written by `npm run icons -w @grnyte/native` from the shared icon list. Do not edit.\n'
const OUTLINED = dirname(createRequire(import.meta.url).resolve('@expo/material-symbols/check.xml'))
/**
 * The package ships outlines only: `npx add-material-symbols --fill -o assets/icons <name>` fetches a filled one.
 * `bolt_fill` and `circle_dashed`, which Material lacks, are drawn after the web's ascent glyphs.
 */
const OWN = join(import.meta.dirname, '../../assets/icons')

const isOwn = (name: string) => existsSync(join(OWN, `${name}.xml`))

const entries: [string, IconEntry][] = Object.entries(ICONS)

export function pathOf(xml: string): string {
  const paths = [...xml.matchAll(/android:pathData="([^"]+)"/g)]
  if (paths.length !== 1) throw new Error(`expected one path, found ${paths.length}`)
  return paths[0][1]
}

const key = (name: string) => (/^[a-z_$][\w$]*$/i.test(name) ? name : `'${name}'`)
const pascal = (name: string) => name.replace(/(^|-)(\w)/g, (_, _dash, letter: string) => letter.toUpperCase())
const sorted = (names: string[]) => [...new Set(names)].sort()
const fileOf = (line: string) => line.slice(line.lastIndexOf('/'))
const record = (rows: string[]) => `{\n${rows.map((row) => `  ${row},\n`).join('')}}`

/** The files beside this one, by name, formatted as the repo formats them. */
export async function generate(): Promise<Record<string, string>> {
  const lucide = sorted(entries.map(([, entry]) => entry.lucide))
  const md = sorted(entries.flatMap(([, entry]) => entry.md ?? []))
  const filled = sorted(entries.flatMap(([, entry]) => (entry.filled ? entry.md : [])))
  const drawables = sorted(entries.flatMap(([, entry]) => (entry.sf && entry.md ? entry.md : [])))

  const files = {
    'drawables.ts':
      HEADER +
      // The order the import lint asks for: own files last, `close_fullscreen.xml` before `close.xml`.
      [...drawables.map((name) => [`_${name}`, name]), ...filled.map((name) => [`_${name}_fill`, `${name}_fill`])]
        .map(
          ([as, name]) =>
            `import ${as} from '${isOwn(name) ? '../../assets/icons' : '@expo/material-symbols'}/${name}.xml'\n`,
        )
        .sort((a, b) => Number(b.includes('@expo')) - Number(a.includes('@expo')) || fileOf(a).localeCompare(fileOf(b)))
        .join('') +
      `\n/** Vector drawables for native controls, by Material Symbol name. */\n` +
      `export const MD_DRAWABLES: Record<string, number> = ${record(drawables.map((name) => `${key(name)}: _${name}`))}\n` +
      `\nexport const MD_FILLED_DRAWABLES: Record<string, number> = ${record(filled.map((name) => `${key(name)}: _${name}_fill`))}\n`,
    'generated.ts':
      HEADER +
      `// fallow-ignore-file code-duplication -- the PWA keeps the same names in its own map, for Svelte components\n` +
      `import type { IconName } from '@grnyte/shared/theme/icons'\n` +
      `import type { LucideIcon } from 'lucide-react-native'\n` +
      lucide.map((name) => `import ${pascal(name)} from 'lucide-react-native/icons/${name}'\n`).join('') +
      `\n/** Deep imports: the barrel loads every icon. */\n` +
      `export const LUCIDE = ${record(entries.map(([name, entry]) => `${key(name)}: ${pascal(entry.lucide)}`))} satisfies Record<IconName, LucideIcon>\n` +
      `\n/** Material Symbol outlines by symbol name, in a 960 box. */\n` +
      `export const MD_PATHS: Record<string, string> = ${paths(md, (name) => join(isOwn(name) ? OWN : OUTLINED, `${name}.xml`))}\n` +
      `\nexport const MD_FILLED_PATHS: Record<string, string> = ${paths(filled, (name) => join(OWN, `${name}_fill.xml`))}\n`,
  }
  return Object.fromEntries(await Promise.all(Object.entries(files).map(([file, text]) => pretty(file, text))))
}

function paths(names: string[], file: (name: string) => string) {
  return record(names.map((name) => `${key(name)}: '${pathOf(readFileSync(file(name), 'utf8'))}'`))
}

async function pretty(file: string, text: string) {
  const path = join(import.meta.dirname, file)
  return [file, await format(text, { ...(await resolveConfig(path)), filepath: path })]
}

if (import.meta.main)
  for (const [file, text] of Object.entries(await generate())) writeFileSync(join(import.meta.dirname, file), text)
