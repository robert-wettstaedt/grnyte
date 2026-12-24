import { serverMutatorDefs, serverMutators } from '$lib/sync/zero/mutators.server'
import { nativeQueueable } from '@grnyte/shared/queue/queueable'
import { getMutator, InputValidationError, isMutator } from '@rocicorp/zero'
import type { StandardSchemaV1 } from '@standard-schema/spec'
import { describe, expect, it } from 'vitest'
import { queueable } from './queueable'
import contract from './queueable.contract.json'

/** Each stored shape: a name lists several when its args name a row by serial or by uuid. */
const intents = Object.entries(contract).flatMap(([name, shapes]) =>
  (Array.isArray(shapes) ? shapes : [shapes]).map((args: unknown) => [name, args] as const),
)

// A device may hold these intents across a release: each name and args shape must stay accepted.
describe('the intents a device may have queued', () => {
  it('has a stored shape for every mutator the web or the native app queues, and no other', () => {
    expect(Object.keys(contract).sort()).toEqual(Object.keys({ ...queueable, ...nativeQueueable }).sort())
  })

  it.each(intents)('the server still accepts a %s intent this release stores', async (name, args) => {
    expect(await run(name, args)).not.toBeInstanceOf(InputValidationError)
    // Control: without it, a body failing before validation would pass the line above.
    expect(await run(name, 'not an object')).toBeInstanceOf(InputValidationError)
  })

  // A plain z.object drops an unknown key, so a renamed field would validate and then default.
  it.each(intents)('keeps every field of a stored %s intent', async (name, args) => {
    const [entity, mutator] = name.split('.') as [string, string]
    const { validator } = (serverMutatorDefs as Defs)[entity][mutator]
    const result = await validator['~standard'].validate(args)

    expect(result.issues).toBeUndefined()
    expect(missingKeys(args, (result as { value: unknown }).value)).toEqual([])
  })
})

type Defs = Record<string, Record<string, { validator: StandardSchemaV1 }>>

function missingKeys(stored: unknown, parsed: unknown, path = ''): string[] {
  if (Array.isArray(stored)) {
    if (!Array.isArray(parsed)) return [path || '(root)']
    return stored.flatMap((item, i) => missingKeys(item, parsed[i], `${path}${i}.`))
  }
  if (!isObject(stored)) return []
  if (!isObject(parsed)) return [path || '(root)']
  return Object.keys(stored).flatMap((key) =>
    key in parsed ? missingKeys(stored[key], parsed[key], `${path}${key}.`) : [`${path}${key}`],
  )
}

const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value != null && !Array.isArray(value)

/** The validator is closed over, so run `fn` on empty stubs: it validates first, then the body fails on them. */
async function run(name: string, args: unknown) {
  const mutator = getMutator(serverMutators, name)
  expect(isMutator(mutator)).toBe(true)
  return Promise.resolve((mutator as { fn: (o: unknown) => unknown }).fn({ args, ctx: {}, tx: {} })).catch(
    (e: unknown) => e,
  )
}
