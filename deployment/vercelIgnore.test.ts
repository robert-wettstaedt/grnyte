import { execFileSync, spawnSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'

const SCRIPT = join(import.meta.dirname, 'vercel-ignore.sh')
const BUILD = 1
const SKIP = 0

let root: string
let remote: string
let work: string

const git = (cwd: string, ...args: string[]) =>
  execFileSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@example.com', ...args], { cwd })
    .toString()
    .trim()

function branchFrom(base: string, name: string) {
  git(work, 'switch', '--quiet', '-C', name, base)
}

function commit(branch: string, file: string): string {
  mkdirSync(dirname(join(work, file)), { recursive: true })
  writeFileSync(join(work, file), `${Math.random()}`)
  git(work, 'add', file)
  git(work, 'commit', '--quiet', '-m', file)
  git(work, 'push', '--quiet', '--force', 'origin', branch)
  return git(work, 'rev-parse', 'HEAD')
}

// Runs the script the way Vercel does: in a depth-10 clone of the pushed branch, from the app's folder.
function run(branch: string, env: Record<string, string> = {}): number {
  const clone = mkdtempSync(join(root, 'clone-'))
  git(root, 'clone', '--quiet', '--depth=10', '--branch', branch, `file://${remote}`, clone)
  mkdirSync(join(clone, 'apps/web'), { recursive: true })
  const result = spawnSync('sh', [SCRIPT], {
    cwd: join(clone, 'apps/web'),
    env: {
      GIT_CONFIG_COUNT: '1',
      GIT_CONFIG_KEY_0: `url.file://${remote}.insteadOf`,
      GIT_CONFIG_VALUE_0: 'https://github.com/owner/repo',
      PATH: process.env.PATH,
      VERCEL_ENV: 'preview',
      VERCEL_GIT_COMMIT_REF: branch,
      VERCEL_GIT_REPO_OWNER: 'owner',
      VERCEL_GIT_REPO_SLUG: 'repo',
      ...env,
    },
  })
  return result.status ?? -1
}

beforeAll(() => {
  root = mkdtempSync(join(tmpdir(), 'vercel-ignore-'))
  remote = join(root, 'remote.git')
  work = join(root, 'work')
  git(root, 'init', '--quiet', '--bare', '--initial-branch=develop', remote)
  // GitHub serves any commit it holds by SHA, a bare repository only on request.
  git(remote, 'config', 'uploadpack.allowAnySHA1InWant', 'true')
  git(root, 'init', '--quiet', '--initial-branch=develop', work)
  git(work, 'remote', 'add', 'origin', remote)
  commit('develop', 'apps/web/src/app.html')
})

afterAll(() => rmSync(root, { force: true, recursive: true }))

describe('a branch without an earlier deployment compares with develop', () => {
  it('skips a change to the native app, the specs and a root document', () => {
    branchFrom('develop', 'native')
    commit('native', 'apps/native/app.json')
    commit('native', 'openspec/changes/x/tasks.md')
    commit('native', 'AGENTS.md')
    expect(run('native')).toBe(SKIP)
  })

  it.each(['apps/web/src/routes/+page.svelte', 'packages/shared/messages/en.json', 'package-lock.json', 'new/file'])(
    'builds a change to %s',
    (file) => {
      branchFrom('develop', 'web')
      commit('web', 'apps/native/app.json')
      commit('web', file)
      expect(run('web')).toBe(BUILD)
    },
  )

  it('builds an earlier web change that the newest commit does not hold', () => {
    branchFrom('develop', 'earlier')
    commit('earlier', 'apps/web/package.json')
    commit('earlier', 'apps/native/app.json')
    expect(run('earlier')).toBe(BUILD)
  })

  it('builds a web file moved into the native app', () => {
    branchFrom('develop', 'moved')
    mkdirSync(join(work, 'apps/native'), { recursive: true })
    git(work, 'mv', 'apps/web/src/app.html', 'apps/native/app.html')
    git(work, 'commit', '--quiet', '-m', 'move')
    git(work, 'push', '--quiet', '--force', 'origin', 'moved')
    expect(run('moved')).toBe(BUILD)
  })

  it('builds a web document, which only looks like a root one', () => {
    branchFrom('develop', 'doc')
    commit('doc', 'apps/web/static/legal.md')
    expect(run('doc')).toBe(BUILD)
  })
})

describe('a branch with an earlier deployment compares with its last built commit', () => {
  it('skips a native change after a built web change', () => {
    branchFrom('develop', 'mixed')
    const built = commit('mixed', 'apps/web/package.json')
    commit('mixed', 'apps/native/app.json')
    expect(run('mixed', { VERCEL_GIT_PREVIOUS_SHA: built })).toBe(SKIP)
  })

  it('builds a web change beyond the depth of the clone', () => {
    branchFrom('develop', 'deep')
    const built = commit('deep', 'apps/native/app.json')
    commit('deep', 'apps/web/package.json')
    for (let i = 0; i < 12; i++) commit('deep', `apps/native/${i}.json`)
    expect(run('deep', { VERCEL_GIT_PREVIOUS_SHA: built })).toBe(BUILD)
  })

  it('compares with a built commit that a force-push took off the branch', () => {
    branchFrom('develop', 'forced')
    const built = commit('forced', 'apps/web/package.json')
    git(work, 'reset', '--quiet', '--hard', 'develop')
    commit('forced', 'apps/native/app.json')
    expect(run('forced', { VERCEL_GIT_PREVIOUS_SHA: built })).toBe(BUILD)
  })

  it('builds when the built commit is gone', () => {
    branchFrom('develop', 'gone')
    commit('gone', 'apps/native/app.json')
    expect(run('gone', { VERCEL_GIT_PREVIOUS_SHA: '0123456789012345678901234567890123456789' })).toBe(BUILD)
  })

  it('builds a redeploy of the built commit', () => {
    branchFrom('develop', 'redeploy')
    const built = commit('redeploy', 'apps/native/app.json')
    expect(run('redeploy', { VERCEL_GIT_PREVIOUS_SHA: built })).toBe(BUILD)
  })
})

describe('branches that always build', () => {
  it('builds production and main, whatever changed', () => {
    branchFrom('develop', 'main')
    const built = commit('main', 'apps/web/package.json')
    commit('main', 'apps/native/app.json')
    expect(run('main', { VERCEL_ENV: 'production', VERCEL_GIT_PREVIOUS_SHA: built })).toBe(BUILD)
    expect(run('main', { VERCEL_GIT_PREVIOUS_SHA: built })).toBe(BUILD)
    expect(run('native', { VERCEL_ENV: 'production' })).toBe(BUILD)
  })

  it('builds develop without an earlier deployment, and skips a native change after one', () => {
    git(work, 'switch', '--quiet', 'develop')
    const built = git(work, 'rev-parse', 'HEAD')
    commit('develop', 'apps/native/app.json')
    expect(run('develop')).toBe(BUILD)
    expect(run('develop', { VERCEL_GIT_PREVIOUS_SHA: built })).toBe(SKIP)
  })
})
