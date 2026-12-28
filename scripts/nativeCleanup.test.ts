import { execFileSync, spawnSync } from 'node:child_process'
import {
  chmodSync,
  copyFileSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  realpathSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'

const FOLDER = '.agents/skills/grnyte-verify-native'
const VOLUME = 'a'.repeat(64)
// No real worktree, simulator or stack carries these, so nothing outside the test can match.
const ISSUE = '990001'
const NAME = `${ISSUE}-own`
const OTHER = '990002-other'

let root: string
let main: string
let own: string
let other: string

const git = (cwd: string, ...args: string[]) =>
  execFileSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@example.com', '-c', 'commit.gpgsign=false', ...args], {
    cwd,
  })
    .toString()
    .trim()

/** A stand-in on PATH: it logs each call and answers from the `case` body. */
function fake(name: string, body: string) {
  const path = join(root, 'bin', name)
  write(path, `#!/bin/sh\necho "${name} $*" >> "${root}/calls"\ncase "$*" in\n${body}\nesac\n`)
  chmodSync(path, 0o755)
}

function write(path: string, content = 'x') {
  mkdirSync(dirname(path), { recursive: true })
  writeFileSync(path, content)
}

const branch = (name: string) => git(main, 'branch', '--list', `feature/${name}`)

const search = (name: string) =>
  `pgrep -fl .claude/worktrees/${name}/node_modules/ .claude/worktrees/${name}/apps/native/node_modules/`

const calls = () => (existsSync(join(root, 'calls')) ? readFileSync(join(root, 'calls'), 'utf8').split('\n') : [])
const deletions = () =>
  calls().filter((call) => / (rm|rmi|delete|prune)\b/.test(call) && !/^(docker|xcrun) \S+ (ls|list)/.test(call))

function docker(containers: string[], volumes: string[] = []) {
  fake(
    'docker',
    [
      `"system df"*) echo '${JSON.stringify({ Images: [], Volumes: [{ Name: VOLUME, Size: '5MB' }] })}' ;;`,
      `"ps -a"*) printf '%s\\n' ${containers.map((row) => `'${row}'`).join(' ')} ;;`,
      `"volume ls"*) printf '%s\\n' ${volumes.join(' ')} ;;`,
      `inspect*) echo ${VOLUME} ;;`,
    ].join('\n'),
  )
}

function run(mode: string, name: string, cwd = main) {
  const result = spawnSync('bash', [join(main, FOLDER, 'cleanup.sh'), mode, name], {
    cwd,
    env: { HOME: join(root, 'home'), PATH: `${join(root, 'bin')}:${process.env.PATH}`, TMPDIR: join(root, 'tmp') },
  })
  return { output: `${result.stdout}${result.stderr}`, status: result.status }
}

function simulators(...names: string[]) {
  const devices = names.map((name) => ({ name, udid: `UDID-${name}` }))
  fake('xcrun', `*"list devices"*) echo '${JSON.stringify({ devices: { ios: devices } })}' ;;`)
}

function worktree(name: string) {
  const path = join(main, '.claude/worktrees', name)
  git(main, 'worktree', 'add', '--quiet', '-b', `feature/${name}`, path)
  write(join(path, 'apps/native/ios/build/DerivedData/x'))
  write(join(path, 'apps/native/android/app/build/x'))
  write(join(path, 'node_modules/lib/android/build/x'))
  return path
}

beforeEach(() => {
  root = realpathSync(mkdtempSync(join(tmpdir(), 'native-cleanup-')))
  main = join(root, 'repo')
  mkdirSync(join(root, 'tmp'))
  mkdirSync(join(root, 'home'))
  git(root, 'init', '--quiet', '--bare', join(root, 'remote.git'))
  git(root, 'init', '--quiet', '--initial-branch=develop', main)
  write(join(main, '.gitignore'), 'node_modules/\nios/\nandroid/\n.claude/\n')
  mkdirSync(join(main, FOLDER), { recursive: true })
  copyFileSync(join(import.meta.dirname, '..', FOLDER, 'cleanup.sh'), join(main, FOLDER, 'cleanup.sh'))
  git(main, 'add', '.')
  git(main, 'commit', '--quiet', '-m', 'start')
  git(main, 'remote', 'add', 'origin', join(root, 'remote.git'))
  git(main, 'push', '--quiet', 'origin', 'develop')
  own = worktree(NAME)
  other = worktree(OTHER)
  simulators()
  docker([])
  fake('gh', '')
  fake('ps', '')
  fake('tmutil', '')
})

afterEach(() => rmSync(root, { force: true, recursive: true }))

describe('cleanup.sh', () => {
  it('only lists in list mode', () => {
    simulators(`grnyte-${ISSUE}`)
    docker([`grnyte-${ISSUE}-db|`])

    const { output, status } = run('list', ISSUE)

    expect(status).toBe(0)
    expect(output).toContain(`simulator grnyte-${ISSUE}`)
    expect(output).toContain(`container grnyte-${ISSUE}-db`)
    expect(output).toContain('apps/native/android/app/build')
    expect(existsSync(join(own, 'apps/native/android/app/build'))).toBe(true)
    expect(deletions()).toEqual([])
  })

  it('takes only the native builds in builds mode, from a worktree with open work too', () => {
    simulators(`grnyte-${ISSUE}`)
    write(join(own, 'half-done.ts'))

    expect(run('builds', NAME).status).toBe(0)

    expect(existsSync(join(own, 'apps/native/ios/build'))).toBe(false)
    expect(existsSync(join(own, 'apps/native/android/app/build'))).toBe(false)
    expect(existsSync(join(own, 'node_modules/lib/android/build'))).toBe(false)
    expect(existsSync(join(own, 'half-done.ts'))).toBe(true)
    expect(existsSync(join(other, 'apps/native/ios/build'))).toBe(true)
    expect(deletions()).toEqual([])
  })

  it('takes everything of the issue in all mode and nothing else', () => {
    simulators(`grnyte-${ISSUE}`, `grnyte-${OTHER}`, 'iPhone 17')
    docker(
      [
        `grnyte-${ISSUE}-db|`,
        `grnyte-ci-${ISSUE}|`,
        `grnyte-${OTHER}-db|`,
        'supabase-db|supabase',
        `grnyte-${ISSUE}-x|supabase`,
      ],
      [`grnyte-${ISSUE}-data`, 'supabase_db-config', VOLUME],
    )
    write(join(root, 'tmp', `grnyte-${ISSUE}-log`))
    write(join(root, 'tmp', 'grnyte-990002-log'))

    const { output, status } = run('all', NAME)

    expect(status).toBe(0)
    expect(deletions()).toEqual([
      `xcrun simctl delete UDID-grnyte-${ISSUE}`,
      `docker rm -f -v grnyte-${ISSUE}-db`,
      `docker volume rm grnyte-${ISSUE}-data`,
    ])
    expect(output).toContain(`not clear whose it is: container grnyte-ci-${ISSUE}`)
    expect(existsSync(join(own, 'apps/native/ios/build'))).toBe(false)
    expect(existsSync(join(root, 'tmp', `grnyte-${ISSUE}-log`))).toBe(false)
    expect(existsSync(join(root, 'tmp', 'grnyte-990002-log'))).toBe(true)
    expect(existsSync(join(other, 'apps/native/ios/build'))).toBe(true)
    expect(git(main, 'branch', '--list', `feature/${OTHER}`)).not.toBe('')
  })

  it('refuses uncommitted work and deletes nothing', () => {
    simulators(`grnyte-${ISSUE}`)
    write(join(own, 'half-done.ts'))

    const { output, status } = run('all', NAME)

    expect(status).toBe(1)
    expect(output).toContain('uncommitted')
    expect(existsSync(join(own, 'apps/native/ios/build'))).toBe(true)
    expect(deletions()).toEqual([])
  })

  it('refuses unpushed commits until their pull request has merged', () => {
    git(own, 'commit', '--quiet', '--allow-empty', '-m', 'work')

    const refused = run('all', NAME)
    expect(refused.status).toBe(1)
    expect(refused.output).toContain('1 unpushed commit(s)')
    expect(existsSync(own)).toBe(true)

    const merged = `*"--state merged"*) echo ${git(own, 'rev-parse', 'HEAD')} ;;`
    fake('gh', merged)
    expect(run('all', NAME).status).toBe(0)

    git(main, 'worktree', 'remove', own)
    fake('gh', '')
    expect(run('all', NAME).output).toContain(`Branch feature/${NAME} is still there: 1 unpushed commit(s)`)
    expect(branch(NAME)).not.toBe('')

    fake('gh', merged)
    expect(run('all', NAME).status).toBe(0)
    expect(branch(NAME)).toBe('')
  })

  it('refuses a worktree that another session holds', () => {
    git(main, 'worktree', 'lock', '--reason', 'claude session', own)

    const { output, status } = run('builds', NAME)

    expect(status).toBe(1)
    expect(output).toContain('another session holds it')
    expect(existsSync(join(own, 'apps/native/ios/build'))).toBe(true)
  })

  it('leaves the worktree it is called from, and takes the branch once the worktree is gone', () => {
    const { output } = run('all', ISSUE, own)
    expect(output).toContain('ExitWorktree')
    expect(output).toContain(`git worktree remove '.claude/worktrees/${NAME}'`)
    expect(existsSync(own)).toBe(true)
    expect(existsSync(join(own, 'apps/native/ios/build'))).toBe(false)

    git(main, 'worktree', 'remove', own)
    expect(run('all', NAME).status).toBe(0)
    expect(branch(NAME)).toBe('')
  })

  it('never removes the worktree itself, and names the command that does', () => {
    const { output, status } = run('all', NAME)

    expect(status).toBe(0)
    expect(output).toContain(`git worktree remove '.claude/worktrees/${NAME}'\n`)
    expect(output).toContain(`cleanup.sh all ${NAME}\n`)
    expect(git(own, 'status', '--porcelain')).toBe('')
    expect(branch(NAME)).not.toBe('')
  })

  it('leaves the search for processes to the agent where ps is blocked, and gives the owner no command', () => {
    fake('ps', '*) exit 1 ;;')

    const { output, status } = run('list', NAME)

    expect(status).toBe(0)
    expect(output).toContain(`Next: look for processes, as a call of its own: ${search(NAME)}\n`)
    expect(output).not.toContain('Note:')
    expect(output).not.toContain('pkill')

    git(main, 'worktree', 'remove', '--force', own)
    expect(run('list', NAME).output).toContain(`${search(NAME)}\n`)
    expect(run('list', ISSUE).output).toContain(`${search(`${ISSUE}-.+`)}\n`)
  })

  it('names a branch that it will not find again without the worktree', () => {
    git(own, 'branch', '--move', 'linear/990001')

    const { output } = run('all', NAME)

    expect(output).toContain('git branch -D linear/990001')
    expect(output).not.toContain(`cleanup.sh all ${NAME}\n`)
  })

  it('finds the branch of a removed worktree that was named with only the number', () => {
    const bare = '990003'
    const path = join(main, '.claude/worktrees', bare)
    git(main, 'worktree', 'add', '--quiet', '-b', `feature/${bare}-long-name`, path)
    expect(run('all', bare).output).toContain(`cleanup.sh all ${bare}\n`)

    git(main, 'worktree', 'remove', path)
    expect(run('all', bare).status).toBe(0)
    expect(branch(`${bare}-long-name`)).toBe('')
  })

  it('leaves what carries only the issue number while the issue has a second worktree', () => {
    worktree(`${ISSUE}-second`)
    simulators(`grnyte-${ISSUE}`, `grnyte-${NAME}`)

    expect(run('all', ISSUE).output).toContain('several worktrees')
    const { output } = run('all', NAME)

    expect(deletions()).toEqual([`xcrun simctl delete UDID-grnyte-${NAME}`])
    expect(output).toContain(`not clear whose it is: simulator grnyte-${ISSUE} `)
    expect(existsSync(join(main, '.claude/worktrees', `${ISSUE}-second`))).toBe(true)
  })

  it("keeps Xcode's downloaded packages whole in builds mode, and only there", () => {
    const app = join(own, 'apps/native/ios/build/DerivedData/app')
    write(join(app, 'Build/x'))
    write(join(app, 'info.plist'))
    // The sandbox forbids deleting these; a folder without write permission stands in for that.
    const hooks = join(app, 'SourcePackages/checkouts/lib/.git/hooks')
    write(join(hooks, 'x'))
    chmodSync(hooks, 0o555)

    try {
      expect(run('builds', NAME).status).toBe(0)
      expect(existsSync(join(app, 'Build'))).toBe(false)
      expect(existsSync(join(app, 'info.plist'))).toBe(true)
      expect(existsSync(join(hooks, 'x'))).toBe(true)

      write(join(app, 'Build/x'))
      const { output, status } = run('all', ISSUE, own)
      expect(status).toBe(0)
      expect(output).toContain('A few kilobytes of git files stay')
      expect(existsSync(join(app, 'Build'))).toBe(false)
    } finally {
      chmodSync(hooks, 0o755)
    }
  })

  it('does not follow a folder that links to another checkout', () => {
    rmSync(join(own, 'node_modules'), { recursive: true })
    symlinkSync(join(other, 'node_modules'), join(own, 'node_modules'))
    rmSync(join(own, 'apps/native/ios'), { recursive: true })
    symlinkSync(join(other, 'apps/native/ios'), join(own, 'apps/native/ios'))

    run('builds', NAME)

    expect(existsSync(join(other, 'node_modules/lib/android/build'))).toBe(true)
    expect(existsSync(join(other, 'apps/native/ios/build'))).toBe(true)
  })

  it('takes the Xcode build folder that points into the worktree', () => {
    const derived = join(root, 'home/Library/Developer/Xcode/DerivedData')
    write(join(derived, 'app-own/info.plist'), `${own}/apps/native/ios/app.xcworkspace`)
    write(join(derived, 'app-other/info.plist'), `${other}/apps/native/ios/app.xcworkspace`)
    write(join(root, 'bin/plutil'), '#!/bin/sh\nfor last; do :; done\ncat "$last"\n')
    chmodSync(join(root, 'bin/plutil'), 0o755)

    expect(run('builds', NAME).status).toBe(0)

    expect(existsSync(join(derived, 'app-own'))).toBe(false)
    expect(existsSync(join(derived, 'app-other'))).toBe(true)
  })

  it.each(['../repo', 'repo', 'gotrue', 'ci'])('refuses the name %s, which starts with no issue number', (name) => {
    docker([`grnyte-${name}-db|`])

    expect(run('all', name).status).toBe(1)
    expect(deletions()).toEqual([])
  })

  it('never takes a bare number for the worktree that is left', () => {
    const second = worktree(`${ISSUE}-second`)
    git(main, 'worktree', 'remove', '--force', own)
    simulators(`grnyte-${ISSUE}-second`)

    expect(run('all', ISSUE).output).toContain('give its full name')
    expect(run('builds', ISSUE).status).toBe(1)
    expect(run('all', NAME).status).toBe(0)

    expect(existsSync(join(second, 'apps/native/ios/build'))).toBe(true)
    expect(deletions()).toEqual([])
    expect(branch(NAME)).toBe('')
    expect(git(main, 'branch', '--list', `feature/${ISSUE}-second`)).not.toBe('')
  })

  it("leaves the items of a worktree whose name starts with this one's", () => {
    worktree(`${NAME}-fix`)
    simulators(`grnyte-${NAME}`, `grnyte-${NAME}-fix`)

    expect(run('all', NAME).output).toContain(`not clear whose it is: simulator grnyte-${NAME}-fix`)
    expect(deletions()).toEqual([`xcrun simctl delete UDID-grnyte-${NAME}`])
  })

  it('never deletes a simulator that all sessions share', () => {
    simulators('grnyte-shared-iphone-1', 'grnyte-shared-ipad-2', `grnyte-${ISSUE}`)

    const statuses = [NAME, '1', '2'].map((name) => run('all', name).status)

    expect(statuses).toEqual([0, 0, 0])
    expect(deletions()).toEqual([`xcrun simctl delete UDID-grnyte-${ISSUE}`])
  })

  it('reads a dot in a worktree name as a dot', () => {
    const [dot, dash] = [worktree(`${ISSUE}-v1.2`), worktree(`${ISSUE}-v1-2`)]
    fake('ps', `*) echo "1 node ${dot}/node_modules/.bin/expo"; echo "2 node ${dash}/node_modules/.bin/expo" ;;`)

    const { output } = run('list', `${ISSUE}-v1.2`)

    expect(output).toContain('process 1: ')
    expect(output).not.toContain('process 2: ')
  })

  it('leaves a git checkout in the temp folder', () => {
    write(join(root, 'tmp', `grnyte-${ISSUE}-review/.git`))
    write(join(root, 'tmp', `grnyte-${ISSUE}/review/.git`))

    expect(run('all', NAME).output).toContain('a git checkout')
    expect(existsSync(join(root, 'tmp', `grnyte-${ISSUE}-review/.git`))).toBe(true)
    expect(existsSync(join(root, 'tmp', `grnyte-${ISSUE}/review/.git`))).toBe(true)
  })

  it('refuses when git cannot say whether the work is safe', () => {
    simulators(`grnyte-${ISSUE}`)
    const gitDir = git(own, 'rev-parse', '--absolute-git-dir')
    const index = readFileSync(join(gitDir, 'index'))
    writeFileSync(join(gitDir, 'index'), 'broken')
    expect(run('all', NAME).output).toContain('git cannot read its status')

    writeFileSync(join(gitDir, 'index'), index)
    write(join(main, '.git/refs/remotes/origin/gone'), `${'1'.repeat(40)}\n`)
    expect(run('all', NAME).output).toContain('git cannot tell')

    rmSync(own, { recursive: true })
    expect(run('all', NAME).output).toContain('its folder is gone')
    expect(deletions()).toEqual([])
  })

  it('names the ignored files that go with the worktree', () => {
    write(join(main, '.git/info/exclude'), 'docs/\n')
    write(join(own, 'docs/notes.md'))

    expect(run('all', NAME).output).toContain('goes with the worktree: docs/')
  })

  it("finds a removed worktree's Xcode build folder and bundler by the issue number", () => {
    git(main, 'worktree', 'remove', '--force', own)
    const derived = join(root, 'home/Library/Developer/Xcode/DerivedData')
    write(join(derived, 'app|own/info.plist'), `${own}/apps/native/ios/app.xcworkspace`)
    write(join(derived, 'app/info.plist'), `${own}/../${OTHER}/apps/native/ios/app.xcworkspace`)
    write(join(root, 'bin/plutil'), '#!/bin/sh\nfor last; do :; done\ncat "$last"\n')
    chmodSync(join(root, 'bin/plutil'), 0o755)
    fake('ps', `*) echo "1 node ${own}/node_modules/.bin/expo start"; echo "2 node ${other}/node_modules/.bin/expo" ;;`)

    const { output } = run('list', ISSUE)
    expect(output).toContain('process 1: ')
    expect(output).not.toContain('process 2: ')

    fake('ps', '')
    expect(run('all', ISSUE).status).toBe(0)
    expect(existsSync(join(derived, 'app|own'))).toBe(false)
    expect(existsSync(join(derived, 'app'))).toBe(true)
  })
})
