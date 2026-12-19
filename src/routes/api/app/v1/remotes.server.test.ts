/**
 * The app's twins of the web remotes, over HTTP with a Bearer caller: an allowed caller gets the web
 * remote's answer, a caller the shared body refuses is refused. Skipped without a database.
 */
import { appCall } from '$lib/auth/app/appRequest.fixture'
import {
  createThrowawayUser,
  dropGuidebookRegion,
  dropThrowawayUser,
  reachable,
  seedUsers,
  sql,
  type SeedUser,
} from '$lib/db/testDb'
import { userContributionCount } from '$lib/entities/event/events.remote'
import { mergePreview } from '$lib/entities/merge/merge.remote'
import { listRegionDecisions, removalPreview } from '$lib/entities/moderation/moderation.remote'
import { regionStats } from '$lib/entities/region/stats.remote'
import { listRegionReports, reportPreview } from '$lib/entities/report/reports.remote'
import { asRequest, requestLocals } from '$lib/remote/testHarness'
import { readQuery } from '$lib/sync/read.remote'
import type { RequestHandler } from '@sveltejs/kit'
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest'
import { GET as adminDecisions } from './admin/decisions/+server'
import { GET as adminErrorLogs } from './admin/error-logs/+server'
import { GET as adminFeedback } from './admin/feedback/+server'
import { POST as adminFeedbackReply } from './admin/feedback/reply/+server'
import { GET as adminRegions } from './admin/regions/+server'
import { GET as adminSyncHealth } from './admin/sync-health/+server'
import { POST as clientErrors } from './client-errors/+server'
import { POST as mergePreviewRoute } from './merge/preview/+server'
import { POST as regionDecisions } from './moderation/region-decisions/+server'
import { POST as removalPreviewRoute } from './moderation/removal-preview/+server'
import { POST as statement } from './moderation/statement/+server'
import { POST as read } from './read/+server'
import { POST as regionDelete } from './regions/delete/+server'
import { POST as deletionPreview } from './regions/deletion-preview/+server'
import { POST as invitations } from './regions/invitations/+server'
import { POST as acceptInvitation } from './regions/invitations/accept/+server'
import { GET as myInvitations } from './regions/invitations/mine/+server'
import { POST as stats } from './regions/stats/+server'
import { POST as tagUsage } from './regions/tag-usage/+server'
import { POST as transfer } from './regions/transfer/+server'
import { POST as reportPreviewRoute } from './reports/preview/+server'
import { POST as regionReports } from './reports/region/+server'
import { GET as sessions } from './sessions/+server'
import { POST as signOutSession } from './sessions/sign-out/+server'
import { POST as uploadImage } from './uploads/image/+server'
import { POST as finalizeVideo } from './uploads/video/+server'
import { POST as startVideo } from './uploads/video/start/+server'
import { POST as contributionCount } from './users/contribution-count/+server'

const video = vi.hoisted(() => ({
  createUpload: async () => ({ expiration: 1, signature: 'sig', token: 'tok', videoId: 'vid' }),
  remove: async () => {},
  verifyUpload: () => false,
}))
vi.mock('$lib/videos/provider.server', () => ({ getVideoProvider: () => video }))

const REGION = '__app_v1_remotes__'

let appAdmin: SeedUser
let owner: SeedUser
let member: SeedUser
let outsider: SeedUser
/** Never joins the region, unlike `outsider`, who accepts an invitation on the way. */
let stranger: SeedUser
let regionFk = 0
let areaIds: number[] = []
let decisionId = 0

type Answer = { body: Record<string, unknown> & { error?: { code: string; field?: string } }; status: number }

/** One request as `who` (anonymous when null), the way the hook leaves an app request. */
async function call(
  handler: RequestHandler,
  key: string,
  who: null | SeedUser,
  body: object = {},
  method: 'GET' | 'POST' = 'POST',
): Promise<Answer> {
  const locals = who == null ? {} : await requestLocals(who.authId)
  const response = await appCall(handler, key, { body, locals, method })
  return { body: await response.json(), status: response.status }
}

/** The web remote's answer for `who`, as JSON travels. */
const web = async (who: SeedUser, run: () => Promise<unknown>) =>
  JSON.parse(JSON.stringify(await asRequest(who.authId, run))) as unknown

beforeAll(async () => {
  if (!reachable) return
  ;({ appAdmin } = await seedUsers({ appAdmin: 'admin@grnyte.rocks' }))
  ;[owner, member, outsider, stranger] = await Promise.all(
    ['owner', 'member', 'outsider', 'stranger'].map((label) => createThrowawayUser(`app-v1-${label}`)),
  )
  await sql`delete from public.client_error_logs where error = '__app_v1_remotes__'`
  const [region] = await sql<{ id: number }[]>`
    insert into public.regions (name, created_by) values (${REGION}, ${owner.userId}) returning id`
  regionFk = region.id
  await sql`
    insert into public.region_members (region_fk, user_fk, auth_user_fk, role, is_active) values
      (${regionFk}, ${owner.userId}, ${owner.authId}, 'region_admin', true),
      (${regionFk}, ${member.userId}, ${member.authId}, 'region_user', true)`
  const areas = await sql<{ id: number }[]>`
    insert into public.areas (name, created_by, region_fk, type) values
      ('Source', ${member.userId}, ${regionFk}, 'sector'), ('Survivor', ${owner.userId}, ${regionFk}, 'sector')
    returning id`
  areaIds = areas.map((area) => area.id)
  const [decision] = await sql<{ id: number }[]>`
    insert into public.moderation_decisions (actor_fk, ground, object_id, object_type, reason, region_fk)
    values (${owner.userId}, 'spam', ${String(areaIds[0])}, 'area', 'Logged', ${regionFk}) returning id`
  decisionId = decision.id
})

afterAll(async () => {
  if (!reachable) return
  await sql`delete from public.moderation_decisions where region_fk = ${regionFk}`
  await sql`delete from public.region_invitations where region_fk = ${regionFk}`
  await sql`delete from public.notifications where region_fk = ${regionFk}`
  await dropGuidebookRegion(regionFk)
  await sql`delete from public.client_error_logs where error = '__app_v1_remotes__'`
  await Promise.all([owner, member, outsider, stranger].map(dropThrowawayUser))
})

describe.skipIf(!reachable)('account', () => {
  it('lists the caller own devices, marking the calling one, and refuses an anonymous caller', async () => {
    const { body } = await call(sessions, 'sessions', member, {}, 'GET')
    const devices = body.devices as { current: boolean; signedInAt: number }[]
    expect(devices.filter((device) => device.current)).toHaveLength(1)
    expect(typeof devices[0].signedInAt).toBe('number')
    const live = await sql`select id from auth.sessions where user_id = ${member.authId}`
    expect(devices.map((device) => (device as unknown as { id: string }).id).sort()).toEqual(
      live.map((row) => row.id as string).sort(),
    )
    expect((await call(sessions, 'sessions', null, {}, 'GET')).status).toBe(401)
  })

  it('never signs out the calling session', async () => {
    const locals = await requestLocals(member.authId)
    const response = await appCall(signOutSession, 'sessions/sign-out', {
      body: { id: locals.claims.session_id },
      locals,
    })
    expect(response.status).toBe(400)
  })
})

describe.skipIf(!reachable)('uploads', () => {
  it('refuses a staging path in another account folder before touching storage', async () => {
    // The owner may attach to the area, so only the folder check stands between them and storage.
    const answer = await call(uploadImage, 'uploads/image', owner, {
      entityId: areaIds[0],
      entityType: 'area',
      stagingPath: `${outsider.authId}/a.png`,
    })
    expect(answer.status).toBe(403)
  })

  it('mints a video upload for a caller and refuses an anonymous one', async () => {
    expect((await call(startVideo, 'uploads/video/start', member)).body).toMatchObject({ videoId: 'vid' })
    expect((await call(startVideo, 'uploads/video/start', null)).status).toBe(401)
  })

  it('refuses a video the caller did not mint', async () => {
    const answer = await call(finalizeVideo, 'uploads/video', member, {
      entityId: areaIds[0],
      entityType: 'area',
      token: 'forged',
      videoId: crypto.randomUUID(),
    })
    expect(answer).toMatchObject({ body: { error: { code: 'media_unknownVideo' } }, status: 403 })
  })
})

describe.skipIf(!reachable)('regions', () => {
  it('answers a member the web stats, and refuses an outsider', async () => {
    const answer = await call(stats, 'regions/stats', member, { regionFk })
    const { gradeCounts, ...rest } = (await asRequest(member.authId, () => regionStats({ regionFk }))) as {
      gradeCounts: Map<number, number>
    }
    expect(answer.body).toEqual({ ...JSON.parse(JSON.stringify(rest)), gradeCounts: Object.fromEntries(gradeCounts) })
    expect((await call(stats, 'regions/stats', outsider, { regionFk })).status).toBe(403)
  })

  it('shows tag usage to the region admin only', async () => {
    expect((await call(tagUsage, 'regions/tag-usage', owner, { regionFk })).body).toEqual({ usage: {} })
    expect((await call(tagUsage, 'regions/tag-usage', outsider, { regionFk })).status).toBe(403)
  })

  it('lets an invitee see and accept only an invitation to their own address', async () => {
    await sql`
      insert into public.region_invitations (region_fk, email, invited_by, token, status, expires_at) values
        (${regionFk}, ${outsider.email}, ${owner.userId}, gen_random_uuid(), 'pending', now() + interval '7 days')`
    const [{ token }] = await sql<{ token: string }[]>`
      select token from public.region_invitations where region_fk = ${regionFk} and email = ${outsider.email}`

    const mine = await call(myInvitations, 'regions/invitations/mine', outsider, {}, 'GET')
    expect(mine.body.invitations).toContainEqual(expect.objectContaining({ regionName: REGION }))
    const pending = await call(invitations, 'regions/invitations', member, { regionFk })
    expect(pending.body.invitations).toContainEqual(expect.objectContaining({ email: outsider.email }))
    expect((await call(invitations, 'regions/invitations', outsider, { regionFk })).status).toBe(403)

    expect((await call(acceptInvitation, 'regions/invitations/accept', member, { token })).status).toBe(403)
    const accepted = await call(acceptInvitation, 'regions/invitations/accept', outsider, { token })
    expect(accepted.body).toEqual({ regionFk, regionName: REGION })
  })

  it('previews and refuses a deletion and a hand-over for the owner only, the body checks run past the gate', async () => {
    expect((await call(deletionPreview, 'regions/deletion-preview', owner, { regionFk })).body).toMatchObject({
      ascents: 0,
    })
    expect((await call(deletionPreview, 'regions/deletion-preview', member, { regionFk })).status).toBe(403)

    const wrongName = await call(regionDelete, 'regions/delete', owner, { name: 'not it', regionFk })
    expect(wrongName.body.error).toEqual({ code: 'regions_deleteWrongName', field: 'name' })
    expect((await call(regionDelete, 'regions/delete', member, { name: REGION, regionFk })).status).toBe(403)

    const handOver = await call(transfer, 'regions/transfer', owner, { regionFk, userFk: member.userId })
    expect(handOver.body.error).toEqual({ code: 'regions_handOverAdminOnly' })
    expect((await call(transfer, 'regions/transfer', member, { regionFk, userFk: member.userId })).status).toBe(403)
  })
})

const refused = { body: { error: { code: 'form_noPermission' } }, status: 403 }

describe.skipIf(!reachable)('moderation and reports', () => {
  it('previews a removal for a moderator as the web does, and refuses a stranger', async () => {
    const target = { id: String(areaIds[0]), kind: 'area' as const }
    const answer = await call(removalPreviewRoute, 'moderation/removal-preview', owner, target)
    expect(answer.body).toEqual(await web(owner, () => removalPreview(target)))
    expect((await call(removalPreviewRoute, 'moderation/removal-preview', stranger, target)).status).toBe(404)
  })

  it('previews a report for a member as the web does, and refuses a stranger', async () => {
    const target = { id: String(areaIds[1]), kind: 'area' as const }
    const answer = await call(reportPreviewRoute, 'reports/preview', member, target)
    expect(answer.body).toEqual(await web(member, () => reportPreview(target)))
    expect((await call(reportPreviewRoute, 'reports/preview', stranger, target)).status).toBe(404)
  })

  it('lists a region decisions and reports to its moderator only', async () => {
    const decisions = await call(regionDecisions, 'moderation/region-decisions', owner, { regionFk })
    expect(decisions.body).toEqual({ decisions: await web(owner, () => listRegionDecisions({ regionFk })) })
    expect(await call(regionDecisions, 'moderation/region-decisions', member, { regionFk })).toMatchObject(refused)

    const reports = await call(regionReports, 'reports/region', owner, { regionFk })
    expect(reports.body).toEqual({ reports: await web(owner, () => listRegionReports({ regionFk })) })
    expect(await call(regionReports, 'reports/region', member, { regionFk })).toMatchObject(refused)
  })

  it('shows a statement to an app admin, never to a region admin who is not its author', async () => {
    expect((await call(statement, 'moderation/statement', appAdmin, { decisionId })).body).toMatchObject({
      reason: 'Logged',
    })
    expect((await call(statement, 'moderation/statement', owner, { decisionId })).status).toBe(404)
  })
})

describe.skipIf(!reachable)('reads', () => {
  it('runs a registered query as the caller, as the web does', async () => {
    const answer = await call(read, 'read', member, { args: {}, name: 'listEvents' })
    expect(answer.body).toEqual({
      data: await web(member, () => readQuery({ args: {}, as: member.authId, name: 'listEvents' })),
    })
    expect((await call(read, 'read', null, { args: {}, name: 'listEvents' })).status).toBe(401)
  })

  it('counts contributions and previews a merge as the web does, the merge for an admin only', async () => {
    const count = await call(contributionCount, 'users/contribution-count', member, { userId: owner.userId })
    expect(count.body).toEqual({ count: await web(member, () => userContributionCount(owner.userId)) })

    const merge = { kind: 'areas' as const, sourceId: areaIds[0], survivorId: areaIds[1] }
    expect((await call(mergePreviewRoute, 'merge/preview', owner, merge)).body).toEqual(
      await web(owner, () => mergePreview(merge)),
    )
    expect((await call(mergePreviewRoute, 'merge/preview', member, merge)).status).toBe(403)
  })
})

describe.skipIf(!reachable)('admin and ops', () => {
  const lists: [RequestHandler, string][] = [
    [adminDecisions, 'admin/decisions'],
    [adminErrorLogs, 'admin/error-logs'],
    [adminFeedback, 'admin/feedback'],
    [adminRegions, 'admin/regions'],
    [adminSyncHealth, 'admin/sync-health'],
  ]

  it.each(lists)('refuses %#: a member is not an app admin', async (handler, key) => {
    expect((await call(handler, key, member, {}, 'GET')).status).toBe(403)
  })

  it('answers an app admin the lists', async () => {
    for (const [handler, key] of lists.slice(0, 4)) {
      expect((await call(handler, key, appAdmin, {}, 'GET')).status).toBe(200)
    }
  })

  it('refuses a feedback reply from a member, and answers an admin a missing row as not found', async () => {
    expect((await call(adminFeedbackReply, 'admin/feedback/reply', member, { id: 1, reply: 'Hi' })).status).toBe(403)
    expect((await call(adminFeedbackReply, 'admin/feedback/reply', appAdmin, { id: -1, reply: 'Hi' })).status).toBe(404)
  })

  it('logs a client error signed out', async () => {
    expect((await call(clientErrors, 'client-errors', null, { error: '__app_v1_remotes__' })).body).toEqual({
      ok: true,
    })
    expect(await sql`select 1 from public.client_error_logs where error = '__app_v1_remotes__'`).toHaveLength(1)
  })
})
