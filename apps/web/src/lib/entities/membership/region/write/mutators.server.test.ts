import {
  createThrowawayUser,
  dropThrowawayUser,
  reachable,
  seedRegion,
  sql,
  type SeedUser,
} from '$lib/infra/db/connection/testDb'
import type { SendEmailInput } from '$lib/infra/email/delivery/send.server'
import { writeClient } from '$lib/infra/remote/harness/testHarness'
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { toLayerForm } from '../settings/settings'

// The region mutators' wiring: settings writers, invitations with the mail after commit, members,
// and the two privileged paths. The bodies' own rules are covered by the `*.server.test.ts` beside them.
// fallow-ignore-next-line code-duplication -- vi.mock is hoisted per file: each suite that sends region mail declares its own
const mail = vi.hoisted(() => ({ result: true, sent: [] as SendEmailInput[] }))
vi.mock('$lib/infra/email/delivery/send.server', () => ({
  sendEmail: async (input: SendEmailInput) => {
    mail.sent.push(input)
    return mail.result
  },
}))

let admin: SeedUser
let member: SeedUser
let invitee: SeedUser
let regionId = 0
let adminClient: ReturnType<typeof writeClient>
let memberClient: ReturnType<typeof writeClient>
let inviteeClient: ReturnType<typeof writeClient>
const founded: number[] = []

beforeAll(async () => {
  if (!reachable) return
  ;({ regionId, user: admin } = await seedRegion('__region_mutators_region__', 'region_admin'))
  await sql`update public.regions set max_members = 10 where id = ${regionId}`
  member = await createThrowawayUser('region_mutators_member')
  invitee = await createThrowawayUser('region_mutators_invitee')
  await sql`
    insert into public.region_members (region_fk, user_fk, auth_user_fk, role, is_active)
    values (${regionId}, ${member.userId}, ${member.authId}, 'region_user', true)`
  adminClient = writeClient(admin.authId)
  memberClient = writeClient(member.authId, member.email)
  inviteeClient = writeClient(invitee.authId, invitee.email)
})

beforeEach(() => {
  mail.result = true
  mail.sent = []
})

afterAll(async () => {
  if (!reachable) return
  const regionIds = [regionId, ...founded]
  await sql`delete from public.notifications where region_fk = any(${regionIds})`
  await sql`delete from public.events where region_fk = any(${regionIds})`
  await sql`delete from public.region_invitations where region_fk = any(${regionIds})`
  await sql`delete from public.region_members where region_fk = any(${regionIds})`
  await sql`delete from public.regions where id = any(${regionIds})`
  await dropThrowawayUser(member)
  await dropThrowawayUser(invitee)
})

const messageOf = (result: { message?: string }) => JSON.parse(result.message ?? '{}').message

async function invitationFor(email: string) {
  const [row] = await sql<{ delivered: Date | null; id: number; sent: Date | null }[]>`
    select id, last_sent_at as sent, last_delivered_at as delivered from public.region_invitations
    where region_fk = ${regionId} and email = ${email}`
  return row
}

const invitedEvents = (email: string) =>
  sql`select 1 from public.events where region_fk = ${regionId} and verb = 'invite' and metadata = ${email}`

const regionName = async () =>
  (await sql<{ name: string }[]>`select name from public.regions where id = ${regionId}`)[0].name

describe.skipIf(!reachable)('region mutators: name', () => {
  const rename = (name: string, was: { name?: string }) =>
    adminClient.push('regions.update', { id: String(regionId), name, was })

  it('renames the region from the name it loaded', async () => {
    expect(await rename('__region_mutators_renamed__', { name: await regionName() })).toEqual({})
    expect(await regionName()).toBe('__region_mutators_renamed__')
  })

  it('refuses a rename over one another admin made since, naming no one, and writes nothing', async () => {
    await sql`update public.regions set name = '__region_theirs__' where id = ${regionId}`

    const result = await rename('__region_mine__', { name: '__region_mutators_renamed__' })

    expect(messageOf(result)).toBe('queued_fieldChanged')
    expect(result.details).toEqual({ conflicts: [{ at: null, by: null, field: 'name' }], field: 'name' })
    expect(await regionName()).toBe('__region_theirs__')
  })

  it('answers a resend that already applied without a conflict', async () => {
    const args = { name: '__region_resent__', was: { name: await regionName() } }
    await rename(args.name, args.was)

    expect(await rename(args.name, args.was)).toEqual({})
    expect(await regionName()).toBe('__region_resent__')
  })

  it('refuses a rename without `was`', async () => {
    const before = await regionName()

    const result = await adminClient.push('regions.update', { id: String(regionId), name: '__region_nowas__' })

    expect(result.error).toBeDefined()
    expect(await regionName()).toBe(before)
  })
})

describe.skipIf(!reachable)('region mutators: settings', () => {
  it('refuses a map-layer edit of a layer removed since, naming the layer', async () => {
    const layer = { name: 'Gone', params: { LAYERS: 'gone' }, type: 'wms', url: 'https://ex.test/gone' } as const
    const result = await adminClient.push('regions.updateMapLayers', {
      id: String(regionId),
      layer: toLayerForm({ ...layer, name: 'Renamed' }),
      was: layer,
    })

    expect(messageOf(result)).toBe('queued_fieldChanged')
    expect(result.details).toEqual({ conflicts: [{ at: null, by: null, field: 'layer' }], field: 'layer' })
  })

  it('adds, refuses a duplicate of, renames and removes a tag', async () => {
    expect(await adminClient.push('regions.addTag', { name: 'Mutated', regionFk: regionId })).toEqual({})
    expect(messageOf(await adminClient.push('regions.addTag', { name: 'Mutated', regionFk: regionId }))).toBe(
      'regions_tagDuplicate',
    )
    expect(await adminClient.push('regions.renameTag', { from: 'Mutated', regionFk: regionId, to: 'Renamed' })).toEqual(
      {},
    )
    expect(await adminClient.push('regions.removeTag', { name: 'Renamed', regionFk: regionId })).toEqual({})
  })

  describe('forecast', () => {
    const TABLES = ['forecast_cells', 'forecast_links', 'forecast_records', 'forecast_usage'] as const
    let elsewhere = 0

    const settings = async () =>
      (await sql<{ settings: null | object }[]>`select settings from public.regions where id = ${regionId}`)[0].settings
    const rows = async (region: number) =>
      Object.fromEntries(
        await Promise.all(
          TABLES.map(async (table) => [
            table,
            (await sql`select 1 from ${sql('public.' + table)} where region_fk = ${region}`).length,
          ]),
        ),
      )
    const ALL = { forecast_cells: 1, forecast_links: 1, forecast_records: 1, forecast_usage: 1 }

    beforeAll(async () => {
      ;({ regionId: elsewhere } = await seedRegion('__region_mutators_forecast__', 'region_admin'))
      founded.push(elsewhere)
      for (const region of [regionId, elsewhere]) {
        const [{ id: area }] = await sql<{ id: number }[]>`
          insert into public.areas (name, region_fk, created_by) values ('Gebiet', ${region}, ${admin.userId}) returning id`
        await sql`insert into public.forecast_links (region_fk, area_fk, crag_id, recheck_after, fixture)
          values (${region}, ${area}, 1, now(), true)`
        await sql`insert into public.forecast_records (region_fk, crag_id, crag_name, date, resolution, refresh_after, fixture)
          values (${region}, 1, 'Crag', '2126-12-21', 'hourly', now(), true)`
        await sql`insert into public.forecast_cells (region_fk, cell, recheck_after, fixture)
          values (${region}, '509:141', now(), true)`
        await sql`insert into public.forecast_usage (region_fk, day, requests) values (${region}, '2126-12-21', 3)`
      }
    })

    afterAll(async () => {
      await sql`delete from public.forecast_usage where region_fk = any(${[regionId, elsewhere]})`
      await sql`delete from public.areas where region_fk = any(${[regionId, elsewhere]})`
    })

    it('refuses a member who administers nothing, and changes nothing', async () => {
      const before = await settings()
      for (const on of [true, false]) {
        const result = await memberClient.push('regions.setForecast', { on, regionFk: regionId })
        expect(messageOf(result)).toBe('form_noPermission')
      }
      expect(await settings()).toEqual(before)
      expect(await rows(regionId)).toEqual(ALL)
    })

    it('switches on for an admin, beside the keys already stored', async () => {
      await sql`update public.regions set settings = '{"tags": ["lip"]}' where id = ${regionId}`

      expect(await adminClient.push('regions.setForecast', { on: true, regionFk: regionId })).toEqual({})

      expect(await settings()).toEqual({ forecast: true, tags: ['lip'] })
      expect(await rows(regionId)).toEqual(ALL)
    })

    it("switches off with the region's forecast, keeping its request count and every other region's rows", async () => {
      expect(await adminClient.push('regions.setForecast', { on: false, regionFk: regionId })).toEqual({})

      expect(await settings()).toMatchObject({ forecast: false })
      expect(await rows(regionId)).toEqual({
        forecast_cells: 0,
        forecast_links: 0,
        forecast_records: 0,
        forecast_usage: 1,
      })
      expect(await rows(elsewhere)).toEqual(ALL)
    })

    it('refuses to write into settings this build cannot read', async () => {
      await sql`update public.regions set settings = '[]' where id = ${regionId}`
      try {
        const result = await adminClient.push('regions.setForecast', { on: true, regionFk: regionId })
        expect(messageOf(result)).toBe('regions_forecastUnreadable')
        expect(await settings()).toEqual([])
      } finally {
        await sql`update public.regions set settings = null where id = ${regionId}`
      }
    })
  })

  it('refuses a member who administers nothing', async () => {
    expect(messageOf(await memberClient.push('regions.addTag', { name: 'Nope', regionFk: regionId }))).toBe(
      'form_noPermission',
    )
  })
})

describe.skipIf(!reachable)('region mutators: invitations', () => {
  it('mails after commit, stamps the delivery, and logs the invitation once it went out', async () => {
    const email = `__region_mutators_ok_${Date.now()}@grnyte.test`
    const result = await adminClient.push('regions.invite', { email, locale: 'de', regionFk: String(regionId) })

    expect(result.data).toEqual({ email })
    expect(mail.sent).toHaveLength(1)
    expect(mail.sent[0]).toMatchObject({ locale: 'de', to: email })
    const row = await invitationFor(email)
    expect(mail.sent[0].idempotencyKey).toBe(`invitation-${row.id}`)
    expect(row.delivered).toEqual(row.sent)
    expect(await invitedEvents(email)).toHaveLength(1)
  })

  it('leaves the delivery empty and logs nothing when the provider refuses the mail', async () => {
    mail.result = false
    const email = `__region_mutators_fail_${Date.now()}@grnyte.test`
    await adminClient.push('regions.invite', { email, regionFk: String(regionId) })

    const row = await invitationFor(email)
    expect(row.sent).not.toBeNull()
    expect(row.delivered).toBeNull()
    expect(await invitedEvents(email)).toHaveLength(0)
  })

  it('mails nobody for an invite it refuses', async () => {
    const result = await memberClient.push('regions.invite', {
      email: `__region_mutators_refused_${Date.now()}@grnyte.test`,
      regionFk: String(regionId),
    })

    expect(messageOf(result)).toBe('form_noPermission')
    expect(mail.sent).toHaveLength(0)
  })

  it('revokes, and restores through the undo', async () => {
    const email = `__region_mutators_revoke_${Date.now()}@grnyte.test`
    await adminClient.push('regions.invite', { email, regionFk: String(regionId) })
    const { id } = await invitationFor(email)

    expect((await adminClient.push('regions.revokeInvitation', { invitationFk: id })).data).toEqual({
      invitationFk: id,
    })
    expect((await sql`select status from public.region_invitations where id = ${id}`)[0].status).toBe('expired')
    expect(await adminClient.push('regions.restoreInvitation', { invitationFk: id })).toEqual({})
    expect((await sql`select status from public.region_invitations where id = ${id}`)[0].status).toBe('pending')
  })

  it('accepts only the invitation addressed to the caller, privileged', async () => {
    await adminClient.push('regions.invite', { email: invitee.email, regionFk: String(regionId) })
    const { id } = await invitationFor(invitee.email)

    // 404, as for an id that is not there: a 403 would tell the caller this is somebody's live invitation.
    const refused = await memberClient.push('regions.acceptInvitation', { invitationFk: id })
    expect(messageOf(refused)).toBe('invite_notFound')
    expect(refused.details).toEqual({ status: 404 })
    const accepted = await inviteeClient.push('regions.acceptInvitation', { invitationFk: id })
    expect(accepted.data).toMatchObject({ regionFk: regionId })
    expect(
      await sql`select 1 from public.region_members where region_fk = ${regionId} and user_fk = ${invitee.userId}`,
    ).toHaveLength(1)
  })
})

describe.skipIf(!reachable)('region mutators: members and founding', () => {
  it('changes a role, removes the member, and restores them from the snapshot', async () => {
    expect(
      await adminClient.push('regions.updateMemberRole', {
        regionFk: regionId,
        role: 'region_maintainer',
        userFk: member.userId,
      }),
    ).toEqual({})

    const removed = await adminClient.push('regions.removeMember', { regionFk: regionId, userFk: member.userId })
    expect(removed.data).toEqual({ regionFk: regionId, role: 'region_maintainer', userFk: member.userId })
    expect(await adminClient.push('regions.restoreMember', removed.data)).toEqual({})
    expect(
      await sql`select 1 from public.region_members where region_fk = ${regionId} and user_fk = ${member.userId}`,
    ).toHaveLength(1)
  })

  it('refuses the owner leaving beside a second admin, and lets that admin leave', async () => {
    await sql`
      insert into public.region_members (region_fk, user_fk, auth_user_fk, role, is_active)
      select ${regionId}, ${invitee.userId}, ${invitee.authId}, 'region_admin', true
      where not exists (select 1 from public.region_members where region_fk = ${regionId} and user_fk = ${invitee.userId})`

    expect(messageOf(await adminClient.push('regions.leave', { regionFk: regionId }))).toMatch(/hand/i)
    expect(await inviteeClient.push('regions.leave', { regionFk: regionId })).toEqual({})
  })

  it('founds a region with its founder as admin, privileged', async () => {
    const result = await memberClient.push('regions.create', { name: '__region_mutators_founded__' })
    const regionFk = (result.data as { regionId: number }).regionId
    founded.push(regionFk)

    const [row] = await sql<{ role: string }[]>`
      select role from public.region_members where region_fk = ${regionFk} and user_fk = ${member.userId}`
    expect(row?.role).toBe('region_admin')
  })
})
