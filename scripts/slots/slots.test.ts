import { spawn } from 'node:child_process'
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { DatabaseSync } from 'node:sqlite'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const CLI = join(import.meta.dirname, 'cli.mjs')
const MINUTE = 60_000
const CONFIG = {
  openSimulators: 2,
  simulators: { ipad: { 'pad-1': 'ID-P1' }, iphone: { 'fone-1': 'ID-F1', 'fone-2': 'ID-F2' } },
}

let home: string
let running: ReturnType<typeof start>[]

function configure(content: string) {
  mkdirSync(join(home, '.config/grnyte'), { recursive: true })
  writeFileSync(join(home, '.config/grnyte/slots.json'), content)
}

/** Starts a command that has to wait, and returns once it has its place. */
async function queue(session: string, args: string[], env?: Record<string, string>) {
  const command = start(session, args, env)
  await shows(command, 'waiting for')
  return command
}

/** Runs the real command to its end. */
async function slots(session: string, ...args: string[]) {
  const command = start(session, args)
  return { code: await command.ended, output: command.output }
}

/** Starts the real command as `session`. */
function start(session: string, args: string[], env: Record<string, string | undefined> = {}) {
  const child = spawn(process.execPath, [CLI, ...args], {
    env: { CLAUDE_CODE_SESSION_ID: session, HOME: home, PATH: process.env.PATH, ...env },
  })
  const command = {
    child,
    ended: new Promise<null | number>((resolve) => child.on('close', resolve)),
    output: '',
  }
  for (const stream of [child.stdout, child.stderr]) stream.on('data', (data) => (command.output += String(data)))
  running.push(command)
  return command
}

const shows = (command: { output: string }, text: string) =>
  vi.waitFor(() => expect(command.output).toContain(text), { interval: 20, timeout: 8000 })

function database<T>(use: (db: DatabaseSync) => T) {
  const db = new DatabaseSync(join(home, '.cache/grnyte-slots/slots.db'), { timeout: 5000 })
  try {
    return use(db)
  } finally {
    db.close()
  }
}

/** Makes a session's last sign of life older. */
const age = (session: string, by: number) =>
  database((db) => db.prepare('UPDATE claims SET seen = seen - ? WHERE holder = ?').run(by, session))
const claims = () => database((db) => db.prepare('SELECT holder, slot, seen FROM claims ORDER BY id').all())
const holders = (slot: string) => claims().flatMap((claim) => (claim.slot === slot ? [claim.holder] : []))

/** Makes a session's slots taken longer ago. */
const backdate = (session: string, by: number) =>
  database((db) => db.prepare('UPDATE claims SET since = since - ? WHERE holder = ?').run(by, session))

/** Long enough for each waiter to have looked again. */
const looks = () => new Promise((resolve) => setTimeout(resolve, 1500))

/** A process id that no longer exists. */
async function goneProcess() {
  const child = spawn(process.execPath, ['-e', ''])
  await new Promise((resolve) => child.on('close', resolve))
  return String(child.pid)
}

beforeEach(() => {
  home = mkdtempSync(join(tmpdir(), 'grnyte-slots-'))
  running = []
  configure(JSON.stringify(CONFIG))
})

afterEach(async () => {
  for (const { child } of running) child.kill()
  await Promise.all(running.map((command) => command.ended))
  rmSync(home, { force: true, recursive: true })
})

describe('configuration', () => {
  it('names the missing file and shows an example', async () => {
    rmSync(join(home, '.config'), { recursive: true })
    const { code, output } = await slots('a', 'status')
    expect(code).toBe(1)
    expect(output).toContain(join(home, '.config/grnyte/slots.json'))
    expect(output).toContain('"openSimulators": 4')
  })

  it.each([
    ['broken JSON', '{', 'cannot read'],
    ['no limit', JSON.stringify({ simulators: {} }), '"openSimulators" is not'],
    ['a limit of 0', JSON.stringify({ ...CONFIG, openSimulators: 0 }), '"openSimulators" is not'],
    ['no kinds', JSON.stringify({ openSimulators: 1, simulators: { 'fone-1': 'ID' } }), 'by kind'],
    ['an empty kind', JSON.stringify({ openSimulators: 1, simulators: { ipad: {} } }), 'by kind'],
    ['no id', JSON.stringify({ openSimulators: 1, simulators: { ipad: { 'pad-1': '' } } }), '"pad-1" has no id'],
    ['a name used twice', JSON.stringify({ openSimulators: 1, simulators: { ipad: { phone: 'ID' } } }), 'used twice'],
    [
      'an id used twice',
      JSON.stringify({ openSimulators: 1, simulators: { ipad: { 'pad-1': 'ID', 'pad-2': 'ID' } } }),
      'used twice',
    ],
  ])('refuses %s', async (_, content, message) => {
    configure(content)
    const { code, output } = await slots('a', 'status')
    expect(code).toBe(1)
    expect(output).toContain(message)
  })

  it('refuses an unknown command and an unknown slot', async () => {
    expect(await slots('a', 'steal', 'phone')).toMatchObject({ code: 1, output: expect.stringContaining('usage:') })
    expect(await slots('a', 'take', 'tv')).toMatchObject({
      code: 1,
      output: expect.stringContaining('no such slot: tv'),
    })
  })
})

describe('take and release', () => {
  it('gives a slot to one of several that ask at once, then to the others', async () => {
    const all = ['a', 'b', 'c', 'd'].map((session) => ({ command: start(session, ['take', 'phone']), session }))
    const served: string[] = []
    while (served.length < all.length) {
      await vi.waitFor(() => expect(holders('phone')).toHaveLength(1), { timeout: 8000 })
      const [holder] = holders('phone')
      const winner = all.find(({ session }) => session === holder)
      expect(await winner?.command.ended).toBe(0)
      served.push(String(holder))
      expect((await slots(String(holder), 'release', 'phone')).code).toBe(0)
    }
    expect(served.toSorted()).toEqual(['a', 'b', 'c', 'd'])
  }, 20_000)

  it('serves in the order of asking', async () => {
    await slots('a', 'take', 'phone')
    const b = await queue('b', ['take', 'phone'])
    const c = await queue('c', ['take', 'phone'])
    await slots('a', 'release', 'phone')
    expect(await b.ended).toBe(0)
    await looks()
    expect(holders('phone')).toEqual(['b'])
    await slots('b', 'release', 'phone')
    expect(await c.ended).toBe(0)
  }, 15_000)

  it('keeps the place of a take that is cut off and repeated', async () => {
    await slots('a', 'take', 'phone')
    const first = await queue('b', ['take', 'phone'])
    await queue('c', ['take', 'phone'])
    first.child.kill('SIGKILL')
    await first.ended
    const again = await queue('b', ['take', 'phone'])
    await slots('a', 'release', 'phone')
    expect(await again.ended).toBe(0)
    expect(holders('phone')).toEqual(['b'])
  }, 15_000)

  it('passes over a waiter that is dead, which keeps its place', async () => {
    await slots('a', 'take', 'phone')
    const b = await queue('b', ['take', 'phone'])
    const c = await queue('c', ['take', 'phone'])
    b.child.kill('SIGKILL')
    await b.ended
    await slots('a', 'release', 'phone')
    await looks()
    expect(holders('phone')).toEqual([])
    age('b', MINUTE / 2)
    expect(await c.ended).toBe(0)
    expect(claims().map((claim) => claim.holder)).toEqual(['b', 'c'])
  }, 15_000)

  it('gives the slot of a holder that is quiet for 15 minutes to the next one', async () => {
    await slots('a', 'take', 'phone')
    const b = await queue('b', ['take', 'phone'])
    age('a', 14 * MINUTE)
    await looks()
    expect(holders('phone')).toEqual(['a'])
    age('a', MINUTE)
    expect(await b.ended).toBe(0)
    expect(await slots('a', 'keep', 'phone')).toMatchObject({
      code: 1,
      output: expect.stringContaining('you do not hold phone. phone is held by'),
    })
  }, 15_000)

  it('refuses a release by a session that does not hold the slot', async () => {
    await slots('a', 'take', 'phone')
    const { code, output } = await slots('b', 'release', 'phone')
    expect(code).toBe(1)
    expect(output).toMatch(/phone is held by \S+ \(a\)/)
    expect(holders('phone')).toEqual(['a'])
  })

  it('ends a waiting take whose place is given up', async () => {
    await slots('a', 'take', 'phone')
    const b = await queue('b', ['take', 'phone'])
    expect((await slots('b', 'release', 'phone')).code).toBe(0)
    expect(await b.ended).toBe(1)
    expect(claims().map((claim) => claim.holder)).toEqual(['a'])
  })

  it('ends a waiting take whose session is gone', async () => {
    await slots('a', 'take', 'phone')
    const b = await queue('b', ['take', 'phone'], { CLAUDE_PID: await goneProcess() })
    expect(await b.ended).toBe(1)
    expect(b.output).toContain('the session is gone')
  })
})

describe('simulators', () => {
  it('serves a kind with a free one and names its id', async () => {
    await slots('a', 'take', 'fone-1')
    expect(await slots('b', 'take', 'iphone')).toMatchObject({
      code: 0,
      output: expect.stringContaining('fone-2 ID-F2'),
    })
  })

  it('counts a simulator already held as the one of its kind', async () => {
    await slots('a', 'take', 'iphone')
    expect(await slots('a', 'take', 'iphone')).toMatchObject({ code: 0, output: expect.stringContaining('fone-1') })
    expect(claims()).toHaveLength(1)
    expect((await slots('a', 'release', 'iphone')).code).toBe(0)
    expect(claims()).toEqual([])
  })

  it('asks for the name when a kind means two that are held', async () => {
    await slots('a', 'take', 'fone-1')
    await slots('a', 'take', 'fone-2')
    expect(await slots('a', 'release', 'iphone')).toMatchObject({
      code: 1,
      output: expect.stringContaining('you hold fone-1 and fone-2: name one'),
    })
    expect(claims()).toHaveLength(2)
  })

  it.each([
    ['iphone', 'fone-1'],
    ['fone-1', 'iphone'],
  ])(
    'ends both takes of a session that waits for %s and %s with one simulator',
    async (first, second) => {
      await slots('b', 'take', 'fone-1')
      await slots('b', 'take', 'fone-2')
      const takes = [await queue('a', ['take', first]), await queue('a', ['take', second])]
      await slots('b', 'release', 'fone-1')
      for (const { ended } of takes) expect(await ended).toBe(0)
      expect(claims().map(({ holder, slot }) => [holder, slot])).toEqual([
        ['b', 'fone-2'],
        ['a', 'fone-1'],
      ])
    },
    15_000,
  )

  it('leaves the simulator of a run alone when the kind is released', async () => {
    const drive = start('a', ['run', 'fone-1', '--', 'sh', '-c', 'echo started; exec sleep 30'])
    await shows(drive, 'started')
    expect(drive.output).toContain('fone-1 ID-F1 is yours')
    await slots('a', 'take', 'fone-2')
    expect((await slots('a', 'release', 'iphone')).code).toBe(0)
    expect(claims().map((claim) => claim.slot)).toEqual(['fone-1'])
  })

  it('takes no more at once than the limit, and leaves other slots alone', async () => {
    await slots('a', 'take', 'fone-1')
    await slots('b', 'take', 'fone-2')
    const c = await queue('c', ['take', 'pad-1'])
    expect((await slots('d', 'take', 'build')).code).toBe(0)
    await looks()
    expect(holders('pad-1')).toEqual([])
    expect(c.output).toContain('status shows who else waits')
    await slots('a', 'release', 'fone-1')
    expect(await c.ended).toBe(0)
  }, 15_000)
})

describe('keep', () => {
  it('is a sign of life, for the holder only', async () => {
    await slots('a', 'take', 'build')
    age('a', 14 * MINUTE)
    expect((await slots('a', 'keep', 'build')).code).toBe(0)
    expect(Number(claims()[0].seen)).toBeGreaterThan(Date.now() - MINUTE)
    expect((await slots('b', 'keep', 'build')).code).toBe(1)
  })

  it.each(['0', '0.5', '31', 'long'])('refuses %s minutes', async (minutes) => {
    await slots('a', 'take', 'build')
    expect(await slots('a', 'keep', 'build', minutes)).toMatchObject({
      code: 1,
      output: expect.stringContaining('minutes go from 1 to 30'),
    })
  })

  it.each(['phone', 'check', 'fone-1'])('keeps %s once at a time in a session', async (slot) => {
    await slots('a', 'take', slot)
    expect(await slots('a', 'keep', slot, '30')).toMatchObject({
      code: 1,
      output: expect.stringContaining(`repeat keep ${slot} without minutes`),
    })
    expect((await slots('a', 'keep', slot)).code).toBe(0)
  })

  it('keeps every slot for minutes in a terminal', async () => {
    const terminal = { CLAUDE_CODE_SESSION_ID: undefined }
    expect(await start('', ['take', 'phone'], terminal).ended).toBe(0)
    const keeper = start('', ['keep', 'phone', '30'], terminal)
    await looks()
    expect(keeper.child.exitCode).toBeNull()
    expect(keeper.output).toBe('')
  })

  it('goes on for the minutes given, until the slot is released', async () => {
    await slots('a', 'take', 'build')
    const keeper = start('a', ['keep', 'build', '30'])
    await looks()
    age('a', 14 * MINUTE)
    await looks()
    expect(Number(claims()[0].seen)).toBeGreaterThan(Date.now() - MINUTE)
    expect(keeper.child.exitCode).toBeNull()
    await slots('a', 'release', 'build')
    expect(await keeper.ended).toBe(0)
  }, 15_000)

  it('goes on when a sign of life fails once', async () => {
    await slots('a', 'take', 'build')
    const keeper = start('a', ['keep', 'build', '30'])
    await looks()
    database((db) => db.exec('ALTER TABLE claims RENAME TO away'))
    await looks()
    database((db) => db.exec('ALTER TABLE away RENAME TO claims'))
    expect(keeper.output).toContain('a sign of life failed: no such table')
    age('a', 14 * MINUTE)
    await looks()
    expect(keeper.child.exitCode).toBeNull()
    expect(Number(claims()[0].seen)).toBeGreaterThan(Date.now() - MINUTE)
  }, 15_000)

  it('ends when its session is gone', async () => {
    await slots('a', 'take', 'build')
    const keeper = start('a', ['keep', 'build', '30'], { CLAUDE_PID: await goneProcess() })
    expect(await keeper.ended).toBe(0)
    expect(holders('build')).toEqual(['a'])
  })
})

describe('run', () => {
  it('returns the exit code of the command and gives the slot back', async () => {
    expect((await slots('a', 'run', 'check', '--', 'sh', '-c', 'exit 7')).code).toBe(7)
    expect(claims()).toEqual([])
  })

  it('gives the slot back when the command does not exist', async () => {
    expect((await slots('a', 'run', 'check', '--', 'no-such-command')).code).toBe(1)
    expect(claims()).toEqual([])
  })

  it('keeps the slot while the command runs', async () => {
    const check = start('a', ['run', 'check', '--', 'sh', '-c', 'echo started; exec sleep 30'])
    await shows(check, 'started')
    const b = await queue('b', ['take', 'check'])
    age('a', 14 * MINUTE)
    await looks()
    expect(Number(claims()[0].seen)).toBeGreaterThan(Date.now() - MINUTE)
    expect(holders('check')).toEqual(['a'])
    expect(b.child.exitCode).toBeNull()
  }, 15_000)

  it('goes on when a sign of life fails once', async () => {
    const check = start('a', ['run', 'check', '--', 'sh', '-c', 'echo started; sleep 6; exit 6'])
    await shows(check, 'started')
    database((db) => db.exec('ALTER TABLE claims RENAME TO away'))
    await looks()
    database((db) => db.exec('ALTER TABLE away RENAME TO claims'))
    expect(await check.ended).toBe(6)
    expect(claims()).toEqual([])
  }, 15_000)

  it('runs the commands of one session one after the other', async () => {
    const first = start('a', ['run', 'check', '--', 'sh', '-c', 'echo started; exec sleep 2'])
    await shows(first, 'started')
    const second = await queue('a', ['run', 'check', '--', 'echo', 'started'])
    expect(second.output).not.toContain('started')
    expect(await first.ended).toBe(0)
    expect(await second.ended).toBe(0)
  }, 15_000)

  it('refuses a slot that its session already holds or waits for', async () => {
    const refusal = { code: 1, output: expect.stringContaining('you already hold or wait for check') }
    await slots('a', 'take', 'check')
    expect(await slots('a', 'run', 'check', '--', 'true')).toMatchObject(refusal)
    await queue('b', ['take', 'check'])
    expect(await slots('b', 'run', 'check', '--', 'true')).toMatchObject(refusal)
    expect(holders('check')).toEqual(['a'])
  })

  it('refuses a simulator while its session waits for that kind', async () => {
    await slots('b', 'take', 'fone-1')
    await slots('b', 'take', 'fone-2')
    await queue('a', ['take', 'iphone'])
    expect(await slots('a', 'run', 'fone-1', '--', 'true')).toMatchObject({
      code: 1,
      output: expect.stringContaining('you already hold or wait for iphone'),
    })
  })

  it('ends what a command that was killed itself has left before it gives the slot back', async () => {
    const worker = `process.on('SIGTERM', () => {}); console.log('worker ' + process.pid); setInterval(() => {}, 1000)`
    const script = `echo "command $$"; "${process.execPath}" -e "${worker}" && echo done`
    const check = start('a', ['run', 'check', '--', 'sh', '-c', script])
    const pidOf = (name: string) => Number(new RegExp(`${name} (\\d+)`).exec(check.output)?.[1])
    await shows(check, 'worker ')
    process.kill(pidOf('command'), 'SIGTERM')
    expect(await check.ended).toBe(143)
    expect(claims()).toEqual([])
    await vi.waitFor(() => expect(() => process.kill(pidOf('worker'), 0)).toThrow('ESRCH'))
  }, 15_000)

  it('ends all that a stopped command has started before it gives the slot back', async () => {
    const worker = `process.on('SIGTERM', () => {}); console.log('worker ' + process.pid); setInterval(() => {}, 1000)`
    const check = start('a', ['run', 'check', '--', 'sh', '-c', `"${process.execPath}" -e "${worker}" && echo done`])
    await vi.waitFor(() => expect(check.output).toMatch(/worker \d+/), 8000)
    const pid = Number(/worker (\d+)/.exec(check.output)?.[1])
    check.child.kill('SIGTERM')
    expect(await check.ended).toBe(143)
    expect(claims()).toEqual([])
    await vi.waitFor(() => expect(() => process.kill(pid, 0)).toThrow('ESRCH'))
  }, 15_000)

  it('lets what a stopped command has started clean up', async () => {
    const worker = `process.on('SIGTERM', () => setTimeout(() => { console.log('cleaned'); process.exit() }, 500)); console.log('started'); setInterval(() => {}, 1000)`
    const check = start('a', ['run', 'check', '--', 'sh', '-c', `"${process.execPath}" -e "${worker}" && echo done`])
    await shows(check, 'started')
    check.child.kill('SIGTERM')
    expect(await check.ended).toBe(143)
    expect(check.output).toContain('cleaned')
  })

  it('passes every signal on', async () => {
    const script = `process.on('SIGINT', () => console.log('first')); process.on('SIGTERM', () => process.exit(4)); console.log('started'); setInterval(() => {}, 1000)`
    const check = start('a', ['run', 'check', '--', process.execPath, '-e', script])
    await shows(check, 'started')
    check.child.kill('SIGINT')
    await shows(check, 'first')
    check.child.kill('SIGTERM')
    expect(await check.ended).toBe(4)
  })

  it('gives the slot back only after a stopped command has ended', async () => {
    const script = `process.on('SIGTERM', () => setTimeout(() => process.exit(3), 1500)); console.log('started'); setInterval(() => {}, 1000)`
    const check = start('a', ['run', 'check', '--', process.execPath, '-e', script])
    await shows(check, 'started')
    check.child.kill('SIGTERM')
    await new Promise((resolve) => setTimeout(resolve, 700))
    expect(holders('check')).toEqual(['a'])
    expect(await check.ended).toBe(3)
    expect(claims()).toEqual([])
  }, 15_000)

  it('stops a command after 20 minutes and fails', async () => {
    const check = start('a', [
      'run',
      'check',
      '--',
      'sh',
      '-c',
      'trap "exit 0" TERM; echo started; while :; do sleep 0.1; done',
    ])
    await shows(check, 'started')
    backdate('a', 19 * MINUTE)
    await looks()
    expect(check.child.exitCode).toBeNull()
    backdate('a', MINUTE)
    expect(await check.ended).toBe(1)
    expect(check.output).toContain('stopped the command: it ran for 20 minutes')
    expect(claims()).toEqual([])
  }, 15_000)

  it('stops a command whose session is gone, also one that ignores it', async () => {
    const owner = spawn(process.execPath, ['-e', 'setInterval(() => {}, 1000)'])
    const script = `process.on('SIGTERM', () => {}); console.log('worker ' + process.pid); setTimeout(() => {}, 20_000)`
    const check = start('a', ['run', 'check', '--', process.execPath, '-e', script], { CLAUDE_PID: String(owner.pid) })
    await shows(check, 'worker ')
    owner.kill('SIGKILL')
    expect(await check.ended).toBe(1)
    expect(check.output).toContain('stopped the command: the session is gone')
    expect(claims()).toEqual([])
    const pid = Number(/worker (\d+)/.exec(check.output)?.[1])
    expect(() => process.kill(pid, 0)).toThrow('ESRCH')
  }, 15_000)

  it('stops a command that has lost its slot as well', async () => {
    const check = start('a', ['run', 'check', '--', 'sh', '-c', 'echo started; exec sleep 12'])
    await shows(check, 'started')
    backdate('a', 20 * MINUTE - 3000)
    await looks()
    database((db) => db.exec('DELETE FROM claims'))
    expect(await check.ended).toBe(1)
    expect(check.output).toContain('check went to somebody else')
    expect(check.output).toContain('stopped the command: it ran for 20 minutes')
  }, 15_000)

  it('names the limit when it is stopped after that', async () => {
    const script = `process.on('SIGTERM', () => console.log('asked')); console.log('started'); setTimeout(() => {}, 12_000)`
    const check = start('a', ['run', 'check', '--', process.execPath, '-e', script])
    await shows(check, 'started')
    backdate('a', 20 * MINUTE)
    await shows(check, 'asked')
    check.child.kill('SIGTERM')
    expect(await check.ended).toBe(1)
    expect(check.output).toContain('stopped the command: it ran for 20 minutes')
  }, 15_000)

  it('gives up its place when it is stopped while it waits', async () => {
    await slots('a', 'take', 'check')
    const waiting = await queue('b', ['run', 'check', '--', 'echo', 'started'])
    waiting.child.kill('SIGTERM')
    expect(await waiting.ended).toBe(143)
    expect(claims().map((claim) => claim.holder)).toEqual(['a'])
  })
})

describe('status', () => {
  it('shows holders, waiters and the limit, and changes nothing', async () => {
    await slots('a', 'take', 'fone-1')
    const b = await queue('b', ['take', 'fone-1'])
    b.child.kill('SIGKILL')
    await b.ended
    age('a', 16 * MINUTE)
    const before = claims()
    const { output } = await slots('c', 'status')
    expect(output).toMatch(/fone-1: \S+ \(a\), for 0 min/)
    expect(output).toMatch(/waiting for fone-1: \S+ \(b\)/)
    expect(output).toContain('simulators taken: 1 of at most 2')
    expect(output).toContain('goes to the next one who asks')
    expect(output).toContain('phone: free')
    expect(claims()).toEqual(before)
  })
})
