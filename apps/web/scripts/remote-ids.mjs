// Prints every remote function id (`<hash>/<export>`) of a built server, sorted, one per line.
// Usage: node scripts/remote-ids.mjs [.svelte-kit/output/server]. Diff two builds' lists to prove ids held.
import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'

const dir = join(process.argv[2] ?? '.svelte-kit/output/server', 'chunks')
const ids = []
for (const file of readdirSync(dir)) {
  const code = readFileSync(join(dir, file), 'utf8')
  for (const [, exportsVar, path, hash] of code.matchAll(/init_remote_functions\((\w+), "([^"]+)", "([^"]+)"\)/g)) {
    const body = code.match(new RegExp(`var ${exportsVar} = (?:/\\* @__PURE__ \\*/ )?__exportAll\\(\\{([^}]*)\\}`))
    if (!body) throw new Error(`no exports object for ${path} in ${file}`)
    for (const [, name] of body[1].matchAll(/(\w+): \(\) =>/g)) ids.push(`${hash}/${name}\t${path}`)
  }
}
if (ids.length === 0) throw new Error(`no remote functions in ${dir}: build first`)
console.log(ids.sort().join('\n'))
