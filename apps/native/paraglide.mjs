import { compile } from '@inlang/paraglide-js'
import { readFile } from 'node:fs/promises'
import { createRequire } from 'node:module'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const { resolve } = createRequire(import.meta.url)

/**
 * Compiles the shared catalogue into `src/paraglide/` (ignored). Metro, Vitest and `npm run check` each run it first,
 * so none reads an old one. Resolved through the package, because a mutation run works in a copy of this folder.
 */
export default async function compileMessages() {
  const outdir = fileURLToPath(new URL('./src/paraglide', import.meta.url))
  await compile({
    // A running Metro or `tsc` reads the folder: overwrite its fixed files, never empty it first.
    cleanOutdir: false,
    outdir,
    // Metro takes three files faster than one per message, and does not drop unused ones either way.
    outputStructure: 'locale-modules',
    project: path.resolve(resolve('@grnyte/shared/messages/en'), '../../project.inlang'),
    strategy: ['globalVariable', 'custom-system', 'baseLocale'],
  })
  // The compiler only warns when its plugin cannot be downloaded, and writes a catalogue without messages.
  if (!/^export /m.test(await readFile(path.join(outdir, 'messages/_index.js'), 'utf8'))) {
    throw new Error('No messages compiled: the inlang plugin in packages/shared/project.inlang did not load.')
  }
}
