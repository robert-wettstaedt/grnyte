// Exits 0 when each fallow baseline holds nothing its version at <base> lacks once git's renames are applied,
// so a file move does not read as baseline growth. Usage: node scripts/ci/baseline-moved.mjs <base> <baseline...>
import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'

/** Rewrites every path in a baseline string (`path`, `path:suffix`, `a|b`) through `renames`. */
const movePath = (value, renames) =>
  value
    .split('|')
    .map((part) => {
      const colon = part.indexOf(':')
      const path = colon === -1 ? part : part.slice(0, colon)
      return (renames.get(path) ?? path) + (colon === -1 ? '' : part.slice(colon))
    })
    .join('|')

const moveAll = (node, renames) => {
  if (typeof node === 'string') return movePath(node, renames)
  if (Array.isArray(node)) return node.map((item) => moveAll(item, renames))
  if (node !== null && typeof node === 'object') {
    return Object.fromEntries(
      Object.entries(node).map(([key, value]) => [movePath(key, renames), moveAll(value, renames)]),
    )
  }
  return node
}

/** True when `head` adds nothing to `base`: every key and array entry exists there, and no count is higher. */
const within = (head, base) => {
  if (typeof head === 'number') return typeof base === 'number' && head <= base
  if (Array.isArray(head)) {
    if (!Array.isArray(base)) return false
    const known = new Set(base.map((item) => JSON.stringify(item)))
    return head.every((item) => known.has(JSON.stringify(item)))
  }
  if (head !== null && typeof head === 'object') {
    if (base === null || typeof base !== 'object') return false
    return Object.entries(head).every(([key, value]) => key in base && within(value, base[key]))
  }
  return head === base
}

export const onlyMoved = (head, base, renames) => within(head, moveAll(base, renames))

const git = (...args) => execFileSync('git', args, { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 })

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [base, ...files] = process.argv.slice(2)
  if (!base || files.length === 0) throw new Error('usage: baseline-moved.mjs <base> <baseline...>')
  const renames = new Map(
    git('-c', 'diff.renameLimit=0', 'diff', '-M', '--name-status', '--diff-filter=R', base, 'HEAD')
      .split('\n')
      .filter(Boolean)
      .map((line) => line.split('\t').slice(1)),
  )
  const grown = files.filter((file) => {
    let before
    try {
      before = JSON.parse(git('show', `${base}:${file}`))
    } catch {
      return false
    }
    return !onlyMoved(JSON.parse(readFileSync(file, 'utf8')), before, renames)
  })
  if (grown.length > 0) {
    console.log(`grown beyond moves: ${grown.join(', ')}`)
    process.exit(1)
  }
  console.log(`only moved since ${base} (${renames.size} renames)`)
}
