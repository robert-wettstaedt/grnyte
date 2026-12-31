// What can be taken. The simulators' names stay in a local file, because this repo is public.
import { readFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { join } from 'node:path'

const PATH = join(homedir(), '.config/grnyte/slots.json')
const FIXED = ['phone', 'build', 'check']

const EXAMPLE = `{
  "openSimulators": 4,
  "simulators": {
    "iphone": { "example-iphone-1": "<UDID>", "example-iphone-2": "<UDID>" },
    "ipad": { "example-ipad-1": "<UDID>" }
  }
}`

const isObject = (value) => typeof value === 'object' && value !== null && !Array.isArray(value)

/** `ids` has every slot with its UDID, `options` the slots each request can be served with. */
export function readConfig() {
  const config = parse()
  const problem = problemOf(config)
  if (problem !== undefined) throw new Error(`${PATH}: ${problem}. Write it like this:\n${EXAMPLE}`)
  const simulators = Object.assign({}, ...Object.values(config.simulators))
  const ids = new Map([...FIXED.map((name) => [name, '']), ...Object.entries(simulators)])
  const kinds = Object.entries(config.simulators).map(([kind, devices]) => [kind, Object.keys(devices)])
  return {
    ids,
    limit: config.openSimulators,
    options: new Map([...[...ids.keys()].map((name) => [name, [name]]), ...kinds]),
    simulators: new Set(Object.keys(simulators)),
  }
}

function parse() {
  try {
    return JSON.parse(readFileSync(PATH, 'utf8'))
  } catch (error) {
    throw new Error(`cannot read ${PATH}: ${error.message}\nWrite it like this:\n${EXAMPLE}`, { cause: error })
  }
}

const isKind = (value) => isObject(value) && Object.keys(value).length > 0

function problemOf(config) {
  if (!isObject(config)) return 'it holds no JSON object'
  if (!Number.isInteger(config.openSimulators) || config.openSimulators < 1) {
    return '"openSimulators" is not a whole number of at least 1'
  }
  if (!isObject(config.simulators) || !Object.values(config.simulators).every(isKind)) {
    return '"simulators" does not list the simulators by kind'
  }
  const kinds = Object.entries(config.simulators)
  const noId = kinds.flatMap(([, devices]) => Object.entries(devices)).find(([, id]) => typeof id !== 'string' || !id)
  if (noId !== undefined) return `"${noId[0]}" has no id`
  // An id under two names would hand one simulator to two sessions.
  const names = [...FIXED, ...kinds.flatMap(([kind, devices]) => [kind, ...Object.entries(devices).flat()])]
  const twice = names.find((name, index) => names.indexOf(name) !== index)
  if (twice !== undefined) return `"${twice}" is used twice`
}
