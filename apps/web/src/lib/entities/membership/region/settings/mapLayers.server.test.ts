/**
 * `regions.updateMapLayers` through the mutate endpoint, in a real RLS transaction: one layer per save, each
 * add, edit, remove, resend and conflict case. Skipped when DATABASE_URL is unreachable, like every other DB-backed suite here.
 */
import { reachable, seedUsers, sql, type SeedUser } from '$lib/infra/db/connection/testDb'
import { pushRefusal, writeClient } from '$lib/infra/remote/harness/testHarness'
import type { MapLayer } from '@grnyte/shared/map/layers/stored'
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { readRegionSettings, toLayerForm, type RegionSettings } from './settings'

const REGION = '__map_layers_region__'
const UNREADABLE = '__map_layers_unreadable_region__'

/** `params` carries `LAYERS`, without which the pasted URL does not parse as a WMS request. */
const STORED: MapLayer = { name: 'Contours', params: { LAYERS: 'contours' }, type: 'wms', url: 'https://ex.test/wms' }
const SUBMITTED: MapLayer = { name: 'Aerial', params: { LAYERS: 'aerial' }, type: 'wms', url: 'https://ex.test/air' }
const TEMPLATE: MapLayer = {
  attributions: null,
  minZoom: null,
  name: 'Relief',
  opacity: null,
  type: 'template',
  url: 'https://ex.test/export?bbox={bbox-epsg-3857}&renderingRule={"rasterFunction":"Hillshade"}',
}

let admin: ReturnType<typeof writeClient>
let outsider: ReturnType<typeof writeClient>
let regionId = 0
let unreadableRegionId = 0

const settingsWith = (mapLayers: MapLayer[]): RegionSettings => ({ ...readRegionSettings({}).settings, mapLayers })

/** The one place a fixture may write `settings` directly: the INSERT, where there is nothing to
 *  merge with. Typed, because an `attributions` string where the schema wants `string[]` is
 *  dropped on read and nothing fails until a browser renders it. */
async function seedRegionWithSettings(name: string, settings: unknown, owner: SeedUser): Promise<number> {
  const [region] = await sql<{ id: number }[]>`
    insert into public.regions (name, created_by, settings)
    values (${name}, ${owner.userId}, ${sql.json(settings as never)}) returning id`
  await sql`
    insert into public.region_members (region_fk, user_fk, auth_user_fk, role, is_active)
    values (${region.id}, ${owner.userId}, ${owner.authId}, 'region_admin', true)`
  return region.id
}

const storedLayers = async (id: number): Promise<unknown> =>
  (await sql<{ layers: unknown }[]>`select settings -> 'mapLayers' as layers from public.regions where id = ${id}`).at(
    0,
  )?.layers

beforeAll(async () => {
  if (!reachable) return

  const users = await seedUsers({ admin: 'admin@grnyte.rocks', outsider: 'user@grnyte.rocks' })
  admin = writeClient(users.admin.authId)
  outsider = writeClient(users.outsider.authId)

  regionId = await seedRegionWithSettings(REGION, settingsWith([STORED]), users.admin)
  // A blob this build cannot read whole: the layer list is not a list. It must refuse differently,
  // because "someone else changed this" would send the admin round a loop reopening cannot leave.
  unreadableRegionId = await seedRegionWithSettings(UNREADABLE, { mapLayers: 'not a list' }, users.admin)
})

beforeEach(async () => {
  if (!reachable) return

  await sql`
    update public.regions set settings = ${sql.json(settingsWith([STORED]) as never)} where id = ${regionId}`
})

afterAll(async () => {
  if (reachable) {
    await sql`delete from public.region_members where region_fk in (${regionId}, ${unreadableRegionId})`
    await sql`delete from public.regions where id in (${regionId}, ${unreadableRegionId})`
  }
  await sql.end()
})

/** `'saved'`, or the i18n key of the refusal: every refusal writes nothing, so "refused" alone would pass on a
 *  validation error the test never meant to trigger. */
async function submit(client: typeof admin, data: Record<string, unknown>): Promise<string | undefined> {
  const result = await client.push('regions.updateMapLayers', data)

  return result.error == null ? 'saved' : pushRefusal(result).message
}

/** What the form writes for `layer`: absent optionals filled in. */
const written = (layer: MapLayer) => ({ attributions: null, minZoom: null, opacity: null, ...layer })
const save = (was: MapLayer | null, layer: MapLayer | null) =>
  submit(admin, { id: String(regionId), layer: layer == null ? null : toLayerForm(layer), was })
const storeLayers = (layers: unknown[]) =>
  sql`update public.regions set settings = ${sql.json(settingsWith(layers as MapLayer[]) as never)} where id = ${regionId}`
const RENAMED: MapLayer = { ...STORED, name: 'Contours 2' }
const MOVED: MapLayer = { ...STORED, url: 'https://ex.test/wms2' }

describe.skipIf(!reachable)('updateRegionMapLayers, one layer per save', () => {
  it('replaces the layer it loaded', async () => {
    expect(await save(STORED, RENAMED)).toBe('saved')
    expect(await storedLayers(regionId)).toEqual([written(RENAMED)])
  })

  it('appends an added layer', async () => {
    expect(await save(null, SUBMITTED)).toBe('saved')
    expect(await storedLayers(regionId)).toEqual([STORED, written(SUBMITTED)])
  })

  it('removes the layer it loaded', async () => {
    expect(await save(STORED, null)).toBe('saved')
    expect(await storedLayers(regionId)).toEqual([])
  })

  it('answers a removal of a layer already gone as applied', async () => {
    await storeLayers([SUBMITTED])

    expect(await save(STORED, null)).toBe('saved')
    expect(await storedLayers(regionId)).toEqual([SUBMITTED])
  })

  it('refuses a removal of a layer changed since, on the layer, naming no one', async () => {
    await storeLayers([{ ...STORED, opacity: 0.5 }])
    const result = await admin.push('regions.updateMapLayers', { id: String(regionId), layer: null, was: STORED })

    expect(pushRefusal(result).message).toBe('queued_fieldChanged')
    expect(result.details).toEqual({ conflicts: [{ at: null, by: null, field: 'layer' }], field: 'layer' })
    expect(await storedLayers(regionId)).toEqual([{ ...STORED, opacity: 0.5 }])
  })

  it('answers an add sent again as applied, once', async () => {
    await save(null, SUBMITTED)

    expect(await save(null, SUBMITTED)).toBe('saved')
    expect(await storedLayers(regionId)).toEqual([STORED, written(SUBMITTED)])
  })

  it('answers an address change sent again as applied, once', async () => {
    await save(STORED, MOVED)

    expect(await save(STORED, MOVED)).toBe('saved')
    expect(await storedLayers(regionId)).toEqual([written(MOVED)])
  })

  it('answers an edit already stored as applied', async () => {
    await storeLayers([written(RENAMED)])

    expect(await save(STORED, RENAMED)).toBe('saved')
    expect(await storedLayers(regionId)).toEqual([written(RENAMED)])
  })

  it('refuses an edit of a layer removed since', async () => {
    await storeLayers([])

    expect(await save(STORED, RENAMED)).toBe('queued_fieldChanged')
    expect(await storedLayers(regionId)).toEqual([])
  })

  it('refuses an edit of a layer another admin changed since', async () => {
    await storeLayers([{ ...STORED, name: 'Theirs' }])

    expect(await save(STORED, RENAMED)).toBe('queued_fieldChanged')
    expect(await storedLayers(regionId)).toEqual([{ ...STORED, name: 'Theirs' }])
  })

  it("keeps another admin's change to a different layer", async () => {
    await storeLayers([STORED, { ...SUBMITTED, opacity: 0.4 }])

    expect(await save(STORED, RENAMED)).toBe('saved')
    expect(await storedLayers(regionId)).toEqual([written(RENAMED), { ...SUBMITTED, opacity: 0.4 }])
  })

  it('refuses an address another layer uses, on the address field', async () => {
    await storeLayers([STORED, SUBMITTED])
    const result = await admin.push('regions.updateMapLayers', {
      id: String(regionId),
      layer: toLayerForm({ ...STORED, params: SUBMITTED.params, url: SUBMITTED.url }),
      was: STORED,
    })

    expect(pushRefusal(result).message).toBe('regions_mapLayerDuplicate')
    expect(result.details).toEqual({ field: 'layer.url' })
    expect(await storedLayers(regionId)).toEqual([STORED, SUBMITTED])
  })

  it('refuses a layer whose address the form would refuse', async () => {
    const result = await admin.push('regions.updateMapLayers', {
      id: String(regionId),
      layer: { ...toLayerForm(STORED), url: 'javascript:alert(1)' },
      was: STORED,
    })

    expect(result.error).toBeDefined()
    expect(await storedLayers(regionId)).toEqual([STORED])
  })

  it('removes a stored layer the form would refuse', async () => {
    // No `LAYERS`: the form cannot parse this address, so the layer could never be saved again.
    const broken: MapLayer = { name: 'Broken', params: {}, type: 'wms', url: 'https://ex.test/broken' }
    await storeLayers([broken, STORED])

    expect(await save(broken, null)).toBe('saved')
    expect(await storedLayers(regionId)).toEqual([STORED])
  })

  it('refuses a save without `was`, and one naming no layer', async () => {
    expect(await submit(admin, { id: String(regionId), layer: toLayerForm(SUBMITTED) })).not.toBe('saved')
    expect(await submit(admin, { id: String(regionId), layer: null, was: null })).not.toBe('saved')
    expect(await storedLayers(regionId)).toEqual([STORED])
  })

  it('refuses an admin of no region at all, before it reads anything', async () => {
    expect(await submit(outsider, { id: String(regionId), layer: toLayerForm(SUBMITTED), was: null })).toBe(
      'form_noPermission',
    )
    expect(await storedLayers(regionId)).toEqual([STORED])
  })

  it('stores a bbox template layer as pasted, and lets the next save replace it', async () => {
    expect(await save(STORED, TEMPLATE)).toBe('saved')
    expect(await storedLayers(regionId)).toEqual([TEMPLATE])

    // Saving again proves the server reads the stored template whole, or it would refuse as unreadable.
    expect(await save(TEMPLATE, SUBMITTED)).toBe('saved')
  })

  it('stores a coverage, reads it back whole, and saves again over it', async () => {
    const covered: MapLayer = { ...TEMPLATE, bounds: [12.03, 46.93, 14.04, 48.06] }

    expect(await save(STORED, covered)).toBe('saved')
    expect(await storedLayers(regionId)).toEqual([covered])
    expect(await save(covered, SUBMITTED)).toBe('saved')
  })

  it('refuses a blob it cannot read whole, rather than calling it a conflict', async () => {
    expect(await submit(admin, { id: String(unreadableRegionId), layer: toLayerForm(SUBMITTED), was: null })).toBe(
      'regions_mapLayersUnreadableBody',
    )
    expect(await storedLayers(unreadableRegionId)).toBe('not a list')
  })
})
