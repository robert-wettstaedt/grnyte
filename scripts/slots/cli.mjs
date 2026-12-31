// Shares the phone, the simulators, the native build and the full check between sessions on one machine.
import { spawn } from 'node:child_process'
import { randomUUID } from 'node:crypto'
import { constants } from 'node:os'
import { basename, join } from 'node:path'
import { setTimeout as sleep } from 'node:timers/promises'
import { readConfig } from './config.mjs'
import { MINUTE, openQueue, QUIET_LIMIT } from './queue.mjs'

// Twice the longest native build that was measured, 14 minutes.
const LONGEST_KEEP = 30
// Twice the longest full check that was measured, 10 minutes.
const LONGEST_RUN = 20
const QUIET = `${QUIET_LIMIT / MINUTE} minutes`
const USAGE = `usage: node scripts/slots/cli.mjs <command>
  take <slot>              wait for the slot and take it; run it in the background, repeating it keeps your place
  keep <slot>              show once that you still work with it
  keep build <minutes>     show it for up to ${LONGEST_KEEP} minutes beside a long build, in the background
  release <slot>           give it back, or give up your place
  run <slot> -- <command>  wait for the slot, hold it while the command runs, for ${LONGEST_RUN} minutes at most, give it back
  status                   who holds what, and who waits
A slot is phone, build, check, a simulator's name or a kind of simulator. A holder that is quiet for ${QUIET} loses it.
Subagents share their session's slots: the session takes one and lets one subagent at a time use it. Each run waits by itself.`

const SECOND = 1000
const STOPS = ['SIGHUP', 'SIGINT', 'SIGTERM']
// Between asking an overdue command to end and killing it.
const PATIENCE = 5 * SECOND

const session = process.env.CLAUDE_CODE_SESSION_ID
const folder = basename(join(import.meta.dirname, '../..'))
const caller = { holder: session ?? 'terminal', label: folder + (session ? ` (${session.slice(0, 8)})` : ''), run: '' }

// A background command can outlive its session. The sandbox hides other processes, but not whether one exists (EPERM).
function sessionIsGone() {
  try {
    if (process.env.CLAUDE_PID) process.kill(Number(process.env.CLAUDE_PID), 0)
  } catch (error) {
    return error.code === 'ESRCH'
  }
  return false
}

const minutes = (since) => `${Math.floor((Date.now() - since) / MINUTE)} min`
const times = (claim) => `for ${minutes(claim.since)}, last sign ${minutes(claim.seen)} ago`
const holders = ({ config, queue }, request) =>
  queue
    .claims()
    .filter((claim) => config.options.get(request).includes(claim.slot))
    .map((claim) => `${claim.slot} is held by ${claim.label} for ${minutes(claim.since)}`)
    .join(', ') || 'Nobody holds it, status shows who else waits and how many simulators are taken'
const named = ({ config }, slot) => [slot, config.ids.get(slot)].filter(Boolean).join(' ')

/** Gives signs of life for the claim until the returned function is called. Calls `overdue` when it was held too long. */
function beat(context, held, overdue) {
  let claim = held
  let lost = false
  const timer = setInterval(() => {
    const renewed = lost ? claim : renewAgain(context, claim)
    if (renewed) claim = renewed
    else {
      lost = true // The limits still count, or a hung command would run beside the new holder's.
      console.error(`${held.slot} went to somebody else while the command runs`)
    }
    if (sessionIsGone()) overdue('the session is gone')
    else if (Date.now() - claim.since >= LONGEST_RUN * MINUTE) overdue(`it ran for ${LONGEST_RUN} minutes`)
  }, SECOND)
  return () => clearInterval(timer)
}

/** Runs the command and returns its exit code, the way a shell reports it. Aborting `limit` ends the command. */
function execute(command, args, limit) {
  return new Promise((resolve, reject) => {
    // A process group of its own: `npm test` starts others, and a stop has to reach and end them all.
    const child = spawn(command, args, { detached: true, stdio: 'inherit' })
    let stopped = false
    const signalAll = (signal) => {
      try {
        return process.kill(-child.pid, signal)
      } catch {
        return false // They have all ended.
      }
    }
    for (const signal of STOPS) {
      process.on(signal, () => {
        stopped = true
        signalAll(signal)
      })
    }
    limit.addEventListener('abort', () => {
      stopped = true
      signalAll('SIGTERM')
      setTimeout(signalAll, PATIENCE, 'SIGKILL').unref()
    })
    child.on('error', reject)
    child.on('exit', async (code, signal) => {
      // Killed itself, by the system or a tool: the others have to end as well.
      if (signal && !stopped) {
        stopped = true
        signalAll('SIGTERM')
      }
      // Two seconds for the others to clean up.
      for (let tries = 0; stopped && tries < 20 && signalAll(0); tries++) await sleep(SECOND / 10)
      if (stopped) signalAll('SIGKILL')
      resolve(code ?? 128 + constants.signals[signal])
    })
  })
}

async function keep(context, request, duration) {
  // An idle session would block the device for as long as its background command runs.
  if (duration !== undefined && session && request !== 'build') {
    throw new Error(`only build can be kept for minutes: repeat keep ${request} without minutes while you work with it`)
  }
  if (duration !== undefined && !(duration >= 1 && duration <= LONGEST_KEEP)) {
    throw new Error(`minutes go from 1 to ${LONGEST_KEEP}, not "${duration}"`)
  }
  const claim = own(context, request)
  if (!claim?.slot) throw new Error(`you do not hold ${request}. ${holders(context, request)}`)
  const end = Date.now() + Number(duration ?? 0) * MINUTE
  let held = context.queue.renew(claim.id)
  while (held && Date.now() < end) {
    await sleep(SECOND)
    if (sessionIsGone()) return
    held = renewAgain(context, held)
  }
  if (!held) console.log(`${claim.slot} is no longer yours`)
}

/** The caller's claim for `request`. A kind has to be clear, or the wrong simulator would be kept or given back. */
function own({ queue }, request) {
  const held = queue.held(caller, request)
  if (held.length > 1) throw new Error(`you hold ${held.map((claim) => claim.slot).join(' and ')}: name one`)
  return queue.find(caller, request)
}

function release(context, request) {
  const claim = own(context, request)
  if (!claim) throw new Error(`you neither hold nor wait for ${request}. ${holders(context, request)}`)
  context.queue.drop(claim.id)
  console.log(claim.slot ? `${claim.slot} is free` : `no longer waiting for ${request}`)
}

let failed = false
/** One of many signs of life: when it fails, the next one may work. Returns nothing only when the claim is gone. */
function renewAgain({ queue }, claim) {
  try {
    return queue.renew(claim.id)
  } catch (error) {
    if (!failed) console.error(`a sign of life failed: ${error.message}. Trying again every second`)
    failed = true
    return claim
  }
}

async function run(context, request, separator, command, ...args) {
  if (separator !== '--' || !command) throw new Error(USAGE)
  const { queue } = context
  const other = queue.rival(caller, request)
  if (other) {
    throw new Error(
      `you already hold or wait for ${other.slot ?? other.wants}: release it first, or start the command without run`,
    )
  }
  const who = { ...caller, run: randomUUID() }
  const stop = new AbortController()
  const limit = new AbortController()
  for (const signal of STOPS) process.on(signal, () => stop.abort(signal))
  try {
    const claim = await waitFor(context, who, request, stop.signal)
    console.error(`${named(context, claim.slot)} is yours while the command runs`)
    const still = beat(context, claim, (reason) => limit.abort(reason))
    process.exitCode = await execute(command, args, limit.signal).finally(still)
    if (limit.signal.aborted) throw new Error(`stopped the command: ${limit.signal.reason}`)
  } catch (error) {
    if (limit.signal.aborted || !stop.signal.aborted) throw error
    process.exitCode = 128 + constants.signals[stop.signal.reason]
  } finally {
    const claim = queue.find(who, request)
    if (claim) queue.drop(claim.id)
  }
}

function status({ config, queue }) {
  const claims = queue.claims()
  for (const slot of config.ids.keys()) {
    const claim = claims.find((each) => each.slot === slot)
    if (!claim) {
      console.log(`${slot}: free`)
      continue
    }
    const quiet = Date.now() - claim.seen > QUIET_LIMIT ? ', goes to the next one who asks' : ''
    console.log(`${slot}: ${claim.label}, ${times(claim)}${quiet}`)
  }
  const open = claims.filter((claim) => config.simulators.has(claim.slot)).length
  console.log(`simulators taken: ${open} of at most ${config.limit}`)
  for (const claim of claims.filter((each) => !each.slot)) {
    console.log(`waiting for ${claim.wants}: ${claim.label}, ${times(claim)}`)
  }
}

async function take(context, request) {
  const { slot } = await waitFor(context, caller, request)
  console.log(`${named(context, slot)} is yours until you are quiet for ${QUIET}.`)
  console.log(`Still working: keep ${slot}. Done: release ${slot}`)
}

async function waitFor(context, who, request, signal) {
  const { queue } = context
  let claim = queue.ask(who, request)
  if (!claim.slot) console.error(`waiting for ${request}. ${holders(context, request)}`)
  while (!claim.slot) {
    await sleep(SECOND, undefined, { signal })
    if (sessionIsGone()) throw new Error(`stopped waiting for ${request}: the session is gone`)
    claim = queue.ask(who, request, true)
    if (!claim) throw new Error(`no longer waiting for ${request}: the place was given up`)
  }
  return claim
}

const COMMANDS = { keep, release, run, status, take }

async function main([name, request, ...rest]) {
  const command = Object.hasOwn(COMMANDS, name ?? '') ? COMMANDS[name] : undefined
  if (!command) throw new Error(USAGE)
  const config = readConfig()
  if (command !== status && !config.options.has(request)) {
    throw new Error(`no such slot: ${request ?? ''}. There are: ${[...config.options.keys()].join(', ')}`)
  }
  await command({ config, queue: openQueue(config) }, request, ...rest)
}

main(process.argv.slice(2)).catch((error) => {
  console.error(`slots: ${error.message}`)
  process.exitCode = 1
})
