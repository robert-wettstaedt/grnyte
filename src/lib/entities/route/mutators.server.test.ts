import { dropGuidebookRegion, reachable, seedBlock, sql } from '$lib/db/testDb'
import { seedWriter } from '$lib/remote/testHarness'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'

// The route mutators' wiring: what each answers and how a refusal arrives. The bodies are
// covered by `routes.server.test.ts` and the restore suites.
const REGION = '__route_mutators_region__'

let regionId: number
let blockId: number
let client: Awaited<ReturnType<typeof seedWriter>>['client']

beforeAll(async () => {
  if (!reachable) return
  const seeded = await seedWriter(REGION)
  ;({ client, regionId } = seeded)
  ;({ blockId } = await seedBlock(regionId, seeded.user.userId, 'route_mutators'))
})

afterAll(async () => {
  if (!reachable) return
  await dropGuidebookRegion(regionId)
})

const create = (name: string) => client.push('routes.create', { blockId: String(blockId), name })

async function liveRoute(id: number) {
  const [row] = await sql<{ name: string }[]>`select name from public.routes where id = ${id} and deleted_at is null`
  return row
}

describe.skipIf(!reachable)('route mutators', () => {
  it('creates a route and answers its id', async () => {
    const result = await create('__route_mutators_created__')
    const id = (result.data as undefined | { id: number })?.id

    expect(result.error).toBeUndefined()
    expect(id).toBeTypeOf('number')
    expect(await liveRoute(id!)).toEqual({ name: '__route_mutators_created__' })
  })

  it('refuses a duplicate name on the name field', async () => {
    await create('__route_mutators_twin__')
    const result = await create('__route_mutators_twin__')

    expect(result.error).toBe('app')
    expect(JSON.parse(result.message ?? '{}')).toMatchObject({ message: 'routes_nameExists' })
    expect(result.details).toEqual({ field: 'name' })
  })

  it('deletes a fresh route, answers the snapshot, and restores from it', async () => {
    const id = ((await create('__route_mutators_undo__')).data as { id: number }).id

    const deleted = await client.push('routes.delete', { id })
    expect(deleted.data).toMatchObject({ mode: 'hard', routeId: id })
    expect(await liveRoute(id)).toBeUndefined()

    const restored = await client.push('routes.restore', deleted.data)
    const routeId = (restored.data as undefined | { routeId: number })?.routeId

    expect(restored.error).toBeUndefined()
    expect(await liveRoute(routeId!)).toEqual({ name: '__route_mutators_undo__' })
  })

  it('refuses a delete of a route that is not there, as the not-found message', async () => {
    const result = await client.push('routes.delete', { id: -1 })

    expect(result.error).toBe('app')
    expect(JSON.parse(result.message ?? '{}')).toMatchObject({ message: 'routes_notFound' })
  })
})
