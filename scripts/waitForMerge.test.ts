import { spawnSync } from 'node:child_process'
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, expect, it } from 'vitest'

let root: string

/** Runs the script with a `gh` that gives one answer per call and repeats the last; `fail` is an exit code 1. */
function run(answers: string[], number = '12') {
  writeFileSync(join(root, 'answers'), answers.join('\n') + '\n')
  const gh = `#!/bin/sh
echo x >> "${root}/calls"
n=$(wc -l < "${root}/calls")
answer=$(head -n "$n" "${root}/answers" | tail -n 1)
[ "$answer" = fail ] && exit 1
echo "$answer"
`
  writeFileSync(join(root, 'gh'), gh, { mode: 0o755 })
  return spawnSync('.agents/skills/start-issue/wait-for-merge.sh', [number], {
    encoding: 'utf8',
    env: { ...process.env, PATH: `${root}:${process.env.PATH}`, WAIT_SECONDS: '0' },
    timeout: 20_000,
  })
}

beforeEach(() => {
  root = mkdtempSync(join(tmpdir(), 'wait-for-merge-'))
})
afterEach(() => rmSync(root, { force: true, recursive: true }))

it('waits while the pull request is open or GitHub does not answer, then names the end state', () => {
  const result = run(['OPEN', 'fail', 'OPEN', 'MERGED'])
  expect(result.stdout).toBe('Pull request 12: MERGED\n')
  expect(result.status).toBe(0)
})

it('ends for a closed pull request too', () => {
  expect(run(['CLOSED']).stdout).toBe('Pull request 12: CLOSED\n')
})

it('gives up when GitHub never answers', () => {
  expect(run(['fail']).status).toBe(1)
})

it('refuses anything but a number', () => {
  expect(run(['MERGED'], '--web').status).toBe(2)
})
