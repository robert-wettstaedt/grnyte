// Files the issue under its parent and on the roadmap project, with the sync's two tokens.
import { isPrivate } from '../core/guard'
import { createSubIssue } from '../edges/github'
import { DENYLIST_FILE, readDenylist } from '../edges/local'

const [parentArg, title] = process.argv.slice(2)
const parent = Number(parentArg)
if (!Number.isInteger(parent) || title == null || title.trim() === '') {
  console.error('usage: npm run issues:followup -- <parent issue> "<title>"')
  process.exit(2)
}

const denylist = readDenylist()
if (denylist == null) {
  console.error(`refusing: no denylist at ${DENYLIST_FILE}`)
  process.exit(2)
}
if (isPrivate(title, denylist)) {
  console.error(
    'refused: the title holds a personal or environment detail (path, address, key or denylisted term). Reword it.',
  )
  process.exit(1)
}

console.log(createSubIssue(parent, title, `follow-up to #${parent}`))
