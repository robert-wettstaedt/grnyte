import { serverMutators } from '$lib/zero/mutators.server'
import { getMutator, InputValidationError, isMutator } from '@rocicorp/zero'
import { describe, expect, it } from 'vitest'
import { queueable } from './queueable'
import contract from './queueable.contract.json'

// A device may hold these intents across a release: each name and args shape must stay accepted.
describe('the intents a device may have queued', () => {
  it('has a stored shape for every queueable mutator, and no other', () => {
    expect(Object.keys(contract).sort()).toEqual(Object.keys(queueable).sort())
  })

  it.each(Object.entries(contract))('the server still accepts a %s intent this release stores', async (name, args) => {
    expect(await run(name, args)).not.toBeInstanceOf(InputValidationError)
    // Control: without it, a body failing before validation would pass the line above.
    expect(await run(name, 'not an object')).toBeInstanceOf(InputValidationError)
  })
})

/** The validator is closed over, so run `fn` on empty stubs: it validates first, then the body fails on them. */
async function run(name: string, args: unknown) {
  const mutator = getMutator(serverMutators, name)
  expect(isMutator(mutator)).toBe(true)
  return Promise.resolve((mutator as { fn: (o: unknown) => unknown }).fn({ args, ctx: {}, tx: {} })).catch(
    (e: unknown) => e,
  )
}
