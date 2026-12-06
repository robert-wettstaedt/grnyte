import { pinnedTx } from '$lib/db/pinned.server'
import { createThrowawayUser, dropThrowawayUser, reachable, seedRegion, sql, type SeedUser } from '$lib/db/testDb'
import { ERASED_COMMENT } from '$lib/entities/user/delete.server'
import { zeroClient } from '$lib/remote/testHarness'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { writeCommentDelete } from './edit.server'

// The reaction mutators' wiring: what each answers, how a refusal arrives, and that a toggle's
// notice runs after commit. The notification fan-out itself is covered by `reaction.server.test.ts`.
let actor: SeedUser
let reactor: SeedUser
let admin: SeedUser
let maintainer: SeedUser
let regionId = 0
let eventId = 0
let actorClient: ReturnType<typeof zeroClient>
let reactorClient: ReturnType<typeof zeroClient>
let adminClient: ReturnType<typeof zeroClient>
let maintainerClient: ReturnType<typeof zeroClient>

beforeAll(async () => {
  if (!reachable) return
  const seeded = await seedRegion('__reaction_mutators_region__')
  actor = seeded.user
  regionId = seeded.regionId
  reactor = await createThrowawayUser('reaction_mutators')
  await sql`
    insert into public.region_members (region_fk, user_fk, auth_user_fk, role, is_active)
    values (${regionId}, ${reactor.userId}, ${reactor.authId}, 'region_user', true)`
  admin = await createThrowawayUser('reaction_mutators_admin')
  maintainer = await createThrowawayUser('reaction_mutators_maintainer')
  await sql`
    insert into public.region_members (region_fk, user_fk, auth_user_fk, role, is_active) values
      (${regionId}, ${admin.userId}, ${admin.authId}, 'region_admin', true),
      (${regionId}, ${maintainer.userId}, ${maintainer.authId}, 'region_maintainer', true)`
  const [event] = await sql<{ id: number }[]>`
    insert into public.events (verb, actor_fk, region_fk, subject_fk)
    values ('join', ${actor.userId}, ${regionId}, ${actor.userId}) returning id`
  eventId = event.id
  actorClient = zeroClient(actor.authId)
  reactorClient = zeroClient(reactor.authId)
  adminClient = zeroClient(admin.authId)
  maintainerClient = zeroClient(maintainer.authId)
})

afterAll(async () => {
  if (!reachable) return
  await actorClient.cleanup()
  await reactorClient.cleanup()
  await adminClient.cleanup()
  await maintainerClient.cleanup()
  await sql`delete from public.moderation_decisions where region_fk = ${regionId}`
  await sql`delete from public.notifications where region_fk = ${regionId}`
  await sql`delete from public.reactions where region_fk = ${regionId}`
  await sql`delete from public.events where region_fk = ${regionId}`
  await sql`delete from public.region_members where region_fk = ${regionId}`
  await sql`delete from public.regions where id = ${regionId}`
  for (const user of [reactor, admin, maintainer]) await dropThrowawayUser(user)
})

const live = (type: 'comment' | 'emoji', userFk: number) => sql`
  select body from public.reactions
  where event_fk = ${eventId} and user_fk = ${userFk} and type = ${type} and deleted_at is null`

const messageOf = (result: { message?: string }) => JSON.parse(result.message ?? '{}').message

describe.skipIf(!reachable)('reaction mutators', () => {
  const removal = { ground: 'harassment', reason: 'Insults another member' } as const

  it('reacts, notifies the actor after commit, and clears on the same emoji', async () => {
    const tap = () => reactorClient.push('reactions.toggle', { emoji: '👍', eventId, userId: reactor.userId })

    expect((await tap()).data).toBe(true)
    expect(await live('emoji', reactor.userId)).toEqual([{ body: '👍' }])
    expect(
      await sql`select 1 from public.notifications where event_fk = ${eventId} and user_fk = ${actor.userId}`,
    ).toHaveLength(1)

    expect((await tap()).data).toBe(false)
    expect(await live('emoji', reactor.userId)).toEqual([])
  })

  it('lands a resent tap in the state it names, telling the actor once', async () => {
    const tap = (on: boolean) =>
      reactorClient.push('reactions.toggle', { emoji: '🙌', eventId, on, userId: reactor.userId })
    const notices = () => sql`
      select 1 from public.notifications where event_fk = ${eventId} and user_fk = ${actor.userId} and source_type = 'reaction'`

    const held = () => sql`
      select id, body from public.reactions
      where event_fk = ${eventId} and user_fk = ${reactor.userId} and type = 'emoji' and deleted_at is null`

    expect((await tap(true)).data).toBe(true)
    const first = await held()
    // Resent: the same row stays, so nothing is written and nobody is told again.
    expect((await tap(true)).data).toBe(true)
    expect(await held()).toEqual(first)
    expect(await notices()).toHaveLength(1)

    expect([(await tap(false)).data, (await tap(false)).data]).toEqual([false, false])
    expect(await live('emoji', reactor.userId)).toEqual([])
    expect(await notices()).toHaveLength(0)

    // Off names one emoji: it leaves another the reader holds.
    await reactorClient.push('reactions.toggle', { emoji: '👍', eventId, on: true, userId: reactor.userId })
    expect((await tap(false)).data).toBe(false)
    expect(await live('emoji', reactor.userId)).toEqual([{ body: '👍' }])
    await reactorClient.push('reactions.toggle', { emoji: '👍', eventId, on: false, userId: reactor.userId })
  })

  it('lands two concurrent taps as one live reaction, not a unique-index failure', async () => {
    const [event] = await sql<{ id: number }[]>`
      insert into public.events (verb, actor_fk, region_fk, subject_fk)
      values ('join', ${actor.userId}, ${regionId}, ${actor.userId}) returning id`
    // Two clients: one client's pushes serialise on its own bookkeeping row.
    const rival = zeroClient(reactor.authId)
    const tap = (by: typeof rival) => by.push('reactions.toggle', { emoji: '👍', eventId: event.id })

    const results = await Promise.all([tap(reactorClient), tap(rival)])
    await rival.cleanup()

    expect(results.map((result) => result.error)).toEqual([undefined, undefined])
    const rows = await sql`
      select 1 from public.reactions
      where event_fk = ${event.id} and user_fk = ${reactor.userId} and deleted_at is null`
    // Taps that serialise are a toggle on then off; only overlapping ones both answer "reacted".
    expect(rows.length).toBe(results.every((result) => result.data) ? 1 : 0)
  })

  it('refuses a reaction on your own event', async () => {
    const result = await actorClient.push('reactions.toggle', { emoji: '👍', eventId, userId: actor.userId })

    expect(messageOf(result)).toBe('form_noPermission')
  })

  it('comments, deletes, and restores through the undo', async () => {
    const posted = await reactorClient.push('reactions.postComment', { body: '  nice line  ', eventId })
    const id = posted.data as number

    expect(await live('comment', reactor.userId)).toEqual([{ body: 'nice line' }])
    expect(
      await sql`select 1 from public.notifications where reaction_fk = ${id} and user_fk = ${actor.userId}`,
    ).toHaveLength(1)
    expect((await reactorClient.push('reactions.deleteComment', { commentId: id })).data).toBe(id)
    expect(await live('comment', reactor.userId)).toEqual([])

    expect(await reactorClient.push('reactions.restoreComment', { commentId: id })).toEqual({})
    expect(await live('comment', reactor.userId)).toEqual([{ body: 'nice line' }])
  })

  it('makes one comment and one notice from a create sent twice under its uuid', async () => {
    const uuid = crypto.randomUUID()
    const send = () => reactorClient.push('reactions.postComment', { body: 'sent twice', eventId, uuid })

    const [first, second] = [await send(), await send()]

    expect(second.data).toBe(first.data)
    expect(await sql`select id from public.reactions where uuid = ${uuid}`).toEqual([{ id: first.data }])
    expect(
      await sql`select 1 from public.notifications where reaction_fk = ${first.data as number} and user_fk = ${actor.userId}`,
    ).toHaveLength(1)
  })

  it('refuses a create under a uuid another member already made', async () => {
    const uuid = crypto.randomUUID()
    await actorClient.push('reactions.postComment', { body: 'first', eventId, uuid })

    const result = await reactorClient.push('reactions.postComment', { body: 'second', eventId, uuid })

    expect(messageOf(result)).toBe('error_server_title')
    expect(await sql`select body from public.reactions where uuid = ${uuid}`).toEqual([{ body: 'first' }])
  })

  it('answers a resend with the first comment after its author deleted it, or its parent went', async () => {
    const root = crypto.randomUUID()
    const reply = crypto.randomUUID()
    const rootId = (await actorClient.push('reactions.postComment', { body: 'root', eventId, uuid: root }))
      .data as number
    const replyArgs = { body: 'reply', eventId, parentId: root, uuid: reply }
    const replyId = (await reactorClient.push('reactions.postComment', replyArgs)).data as number
    await reactorClient.push('reactions.deleteComment', { commentId: reply })
    await actorClient.push('reactions.deleteComment', { commentId: root })

    expect((await reactorClient.push('reactions.postComment', replyArgs)).data).toBe(replyId)
    expect((await actorClient.push('reactions.postComment', { body: 'root', eventId, uuid: root })).data).toBe(rootId)
    expect(await sql`select parent_fk from public.reactions where id = ${replyId}`).toEqual([{ parent_fk: rootId }])
  })

  it('deletes and restores a comment named by its uuid', async () => {
    const uuid = crypto.randomUUID()
    const id = (await reactorClient.push('reactions.postComment', { body: 'by uuid', eventId, uuid })).data as number

    expect((await reactorClient.push('reactions.deleteComment', { commentId: uuid })).data).toBe(id)
    expect(await reactorClient.push('reactions.restoreComment', { commentId: uuid })).toEqual({})
    expect(await sql`select body, deleted_at from public.reactions where id = ${id}`).toEqual([
      { body: 'by uuid', deleted_at: null },
    ])
  })

  it('answers a delete and a restore sent twice as applied, writing once', async () => {
    const id = (await reactorClient.push('reactions.postComment', { body: 'twice', eventId })).data as number
    const stamp = () => sql`select deleted_at from public.reactions where id = ${id}`

    expect((await reactorClient.push('reactions.deleteComment', { commentId: id })).data).toBe(id)
    const first = await stamp()
    expect((await reactorClient.push('reactions.deleteComment', { commentId: id })).data).toBe(id)
    expect(await stamp()).toEqual(first)
    expect(await sql`select 1 from public.deleted_comments where reaction_fk = ${id}`).toHaveLength(1)

    expect(await reactorClient.push('reactions.restoreComment', { commentId: id })).toEqual({})
    expect(await reactorClient.push('reactions.restoreComment', { commentId: id })).toEqual({})
    expect(await live('comment', reactor.userId)).toContainEqual({ body: 'twice' })
  })

  it('answers an author delete after an admin removal as applied, keeping nothing to undo', async () => {
    const id = (await reactorClient.push('reactions.postComment', { body: 'removed first', eventId })).data as number
    await adminClient.push('reactions.deleteComment', { commentId: id, removal })

    expect((await reactorClient.push('reactions.deleteComment', { commentId: id })).data).toBe(id)
    expect(await sql`select removed_by from public.reactions where id = ${id}`).toEqual([{ removed_by: 'admin' }])
    expect(messageOf(await reactorClient.push('reactions.restoreComment', { commentId: id }))).toBe('form_noPermission')
  })

  it('makes one comment from two sends of one uuid racing, answering both with it', async () => {
    const uuid = crypto.randomUUID()
    const rival = zeroClient(reactor.authId)
    const sendBy = (by: typeof rival) => by.push('reactions.postComment', { body: 'raced', eventId, uuid })

    const results = await Promise.all([sendBy(reactorClient), sendBy(rival)])
    await rival.cleanup()

    const [{ id }] = await sql<{ id: number }[]>`select id from public.reactions where uuid = ${uuid}`
    expect(results.map((result) => result.data ?? messageOf(result))).toEqual([id, id])
  })

  it('refuses a reply to a deleted comment, to one on another card, or to an emoji', async () => {
    const [other] = await sql<{ id: number }[]>`
      insert into public.events (verb, actor_fk, region_fk, subject_fk)
      values ('join', ${actor.userId}, ${regionId}, ${actor.userId}) returning id`
    const deleted = (await actorClient.push('reactions.postComment', { body: 'gone', eventId })).data as number
    await actorClient.push('reactions.deleteComment', { commentId: deleted })
    const elsewhere = (await actorClient.push('reactions.postComment', { body: 'there', eventId: other.id }))
      .data as number
    await reactorClient.push('reactions.toggle', { emoji: '🤔', eventId, on: true })
    const [emoji] = await sql<{ id: number }[]>`
      select id from public.reactions where event_fk = ${eventId} and body = '🤔' and deleted_at is null`

    for (const parentId of [deleted, elsewhere, emoji.id]) {
      const result = await reactorClient.push('reactions.postComment', { body: 'answer', eventId, parentId })
      expect(messageOf(result)).toBe('form_noPermission')
    }
    await reactorClient.push('reactions.toggle', { emoji: '🤔', eventId, on: false })
  })

  it('refuses a delete of an emoji as if it were a comment', async () => {
    await reactorClient.push('reactions.toggle', { emoji: '🔥', eventId, on: true })
    const [emoji] = await sql<{ id: number }[]>`
      select id from public.reactions where event_fk = ${eventId} and body = '🔥' and deleted_at is null`

    expect(messageOf(await reactorClient.push('reactions.deleteComment', { commentId: emoji.id }))).toBe(
      'form_noPermission',
    )
    expect(await sql`select deleted_at from public.reactions where id = ${emoji.id}`).toEqual([{ deleted_at: null }])
    await reactorClient.push('reactions.toggle', { emoji: '🔥', eventId, on: false })
  })

  it('refuses a restore of somebody else comment, deleted or standing', async () => {
    const standing = (await actorClient.push('reactions.postComment', { body: 'standing', eventId })).data as number
    const deleted = (await actorClient.push('reactions.postComment', { body: 'mine to undo', eventId })).data as number
    await actorClient.push('reactions.deleteComment', { commentId: deleted })

    for (const commentId of [standing, deleted]) {
      expect(messageOf(await reactorClient.push('reactions.restoreComment', { commentId }))).toBe('form_noPermission')
    }
    expect(await sql`select deleted_at is not null as gone from public.reactions where id = ${deleted}`).toEqual([
      { gone: true },
    ])
  })

  it('refuses an unknown uuid as a comment not found', async () => {
    const unknown = crypto.randomUUID()

    for (const result of [
      await reactorClient.push('reactions.postComment', { body: 'orphan', eventId, parentId: unknown }),
      await reactorClient.push('reactions.deleteComment', { commentId: unknown }),
      await reactorClient.push('reactions.restoreComment', { commentId: unknown }),
    ]) {
      expect(messageOf(result)).toBe('comments_notFound')
    }
  })

  it('keeps the replies of others when an author deletes their thread root', async () => {
    const root = (await actorClient.push('reactions.postComment', { body: 'root', eventId })).data as number
    const reply = await reactorClient.push('reactions.postComment', { body: 'answer', eventId, parentId: root })

    await actorClient.push('reactions.deleteComment', { commentId: root })

    expect(await sql`select deleted_at from public.reactions where id = ${reply.data as number}`).toEqual([
      { deleted_at: null },
    ])
  })

  it('undoes the delete of the last reply under a deleted root', async () => {
    const root = (await actorClient.push('reactions.postComment', { body: 'gone root', eventId })).data as number
    const reply = (await reactorClient.push('reactions.postComment', { body: 'last', eventId, parentId: root }))
      .data as number
    await actorClient.push('reactions.deleteComment', { commentId: root })
    await reactorClient.push('reactions.deleteComment', { commentId: reply })
    const count = async () =>
      (await sql<{ comment_count: number }[]>`select comment_count from public.events where id = ${eventId}`)[0]
        .comment_count
    const before = await count()

    expect(await reactorClient.push('reactions.restoreComment', { commentId: reply })).toEqual({})
    expect(await sql`select deleted_at from public.reactions where id = ${reply}`).toEqual([{ deleted_at: null }])
    // The reply is counted again; the placeholder root is not.
    expect(await count()).toBe(before + 1)
  })

  it('refuses a delete of somebody else comment', async () => {
    const posted = await reactorClient.push('reactions.postComment', { body: 'mine', eventId })

    const result = await actorClient.push('reactions.deleteComment', { commentId: posted.data as number })
    expect(messageOf(result)).toBe('form_noPermission')
  })

  it('lets a region admin remove a member comment, keeping its words only in the decision', async () => {
    const id = (await reactorClient.push('reactions.postComment', { body: 'rude words', eventId })).data as number

    expect((await adminClient.push('reactions.deleteComment', { commentId: id, removal })).data).toBe(id)

    expect(
      await sql`select body, removed_by, deleted_at is not null as gone, user_fk, auth_user_fk from public.reactions where id = ${id}`,
    ).toEqual([{ auth_user_fk: null, body: ERASED_COMMENT, gone: true, removed_by: 'admin', user_fk: null }])
    expect(
      await sql`select ground, reason, removed_body, object_type from public.moderation_decisions where object_type = 'comment' and object_id = ${String(id)}`,
    ).toEqual([{ ground: 'harassment', object_type: 'comment', reason: removal.reason, removed_body: 'rude words' }])
  })

  it('refuses a maintainer removing somebody else comment', async () => {
    const id = (await reactorClient.push('reactions.postComment', { body: 'mine too', eventId })).data as number

    expect(messageOf(await maintainerClient.push('reactions.deleteComment', { commentId: id, removal }))).toBe(
      'form_noPermission',
    )
    expect(await sql`select deleted_at from public.reactions where id = ${id}`).toEqual([{ deleted_at: null }])
  })

  it('refuses an admin deleting somebody else comment without a ground and reason', async () => {
    const id = (await reactorClient.push('reactions.postComment', { body: 'still here', eventId })).data as number

    expect(messageOf(await adminClient.push('reactions.deleteComment', { commentId: id }))).toBe('form_noPermission')
    expect(await sql`select deleted_at from public.reactions where id = ${id}`).toEqual([{ deleted_at: null }])
  })

  // The row stays for its replies and syncs to every reader, so it keeps nothing of its author.
  it('marks an author own delete as theirs, and leaves neither words nor author on the row', async () => {
    const id = (await reactorClient.push('reactions.postComment', { body: 'oops', eventId })).data as number

    await reactorClient.push('reactions.deleteComment', { commentId: id })

    expect(await sql`select body, removed_by, user_fk, auth_user_fk from public.reactions where id = ${id}`).toEqual([
      { auth_user_fk: null, body: ERASED_COMMENT, removed_by: 'author', user_fk: null },
    ])
  })

  it('refuses the undo once the cleanup dropped the kept words', async () => {
    const id = (await reactorClient.push('reactions.postComment', { body: 'too late', eventId })).data as number
    await reactorClient.push('reactions.deleteComment', { commentId: id })
    await sql`delete from public.deleted_comments where reaction_fk = ${id}`

    expect(messageOf(await reactorClient.push('reactions.restoreComment', { commentId: id }))).toBe('form_noPermission')
  })

  it('refuses the undo to somebody removed from the region since', async () => {
    const id = (await reactorClient.push('reactions.postComment', { body: 'then I left', eventId })).data as number
    await reactorClient.push('reactions.deleteComment', { commentId: id })
    await sql`update public.region_members set is_active = false where region_fk = ${regionId} and user_fk = ${reactor.userId}`
    try {
      expect(messageOf(await reactorClient.push('reactions.restoreComment', { commentId: id }))).toBe(
        'form_noPermission',
      )
    } finally {
      await sql`update public.region_members set is_active = true where region_fk = ${regionId} and user_fk = ${reactor.userId}`
    }
  })

  /** A fresh comment and the delete plan its gate would hand the writer. */
  const postedPlan = async (body: string) => {
    const id = (await reactorClient.push('reactions.postComment', { body, eventId })).data as number
    const [comment] = await sql<{ body: string; event_fk: number; user_fk: number }[]>`
      select body, event_fk, user_fk from public.reactions where id = ${id}`
    return { id, plan: { comment: { body: comment.body, eventFk: comment.event_fk, id, userFk: comment.user_fk } } }
  }

  // Two deletes racing past their gates: the second must not stamp the row a second time.
  it('writes no second delete over a comment already down', async () => {
    const { id, plan } = await postedPlan('raced')
    await pinnedTx((tx) => writeCommentDelete(tx as never, plan, () => {}))

    await pinnedTx((tx) => writeCommentDelete(tx as never, plan, () => {}))
    expect(await sql`select 1 from public.deleted_comments where reaction_fk = ${id}`).toHaveLength(1)
  })

  // Past both gates, the admin's removal lands first: the author's delete must keep no copy to undo it with.
  it('keeps no undo copy for an author delete that raced an admin removal', async () => {
    const { id, plan } = await postedPlan('raced removal')
    await adminClient.push('reactions.deleteComment', { commentId: id, removal })

    await pinnedTx((tx) => writeCommentDelete(tx as never, plan, () => {}))
    expect(await sql`select 1 from public.deleted_comments where reaction_fk = ${id}`).toHaveLength(0)
    expect(messageOf(await reactorClient.push('reactions.restoreComment', { commentId: id }))).toBe('form_noPermission')
  })

  it('keeps the replies when an admin removes their root', async () => {
    const root = (await reactorClient.push('reactions.postComment', { body: 'removed root', eventId })).data as number
    const reply = await actorClient.push('reactions.postComment', { body: 'answer', eventId, parentId: root })

    await adminClient.push('reactions.deleteComment', { commentId: root, removal })

    expect(await sql`select deleted_at from public.reactions where id = ${reply.data as number}`).toEqual([
      { deleted_at: null },
    ])
  })

  it('refuses the author an undo of an admin removal of their comment', async () => {
    const id = (await reactorClient.push('reactions.postComment', { body: 'taken down', eventId })).data as number
    await adminClient.push('reactions.deleteComment', { commentId: id, removal })

    expect(messageOf(await reactorClient.push('reactions.restoreComment', { commentId: id }))).toBe('form_noPermission')
    expect(await sql`select deleted_at is not null as gone from public.reactions where id = ${id}`).toEqual([
      { gone: true },
    ])
  })

  const removed = async () => {
    const id = (await reactorClient.push('reactions.postComment', { body: 'harsh words', eventId })).data as number
    await adminClient.push('reactions.deleteComment', { commentId: id, removal })
    return id
  }
  const noticesTo = (type: string) =>
    sql`select 1 from public.notifications where user_fk = ${reactor.userId} and source_type = ${type} and region_fk = ${regionId}`

  it('undoes a removal before its author read the notice: the comment is back and the notice gone', async () => {
    await sql`delete from public.notifications where user_fk = ${reactor.userId}`
    const id = await removed()
    expect(await noticesTo('content_removed')).toHaveLength(1)

    expect(await adminClient.push('moderation.undoRemoval', { id: String(id), kind: 'comment' })).toEqual({})

    expect(
      await sql`select body, deleted_at, removed_by, user_fk, auth_user_fk from public.reactions where id = ${id}`,
    ).toEqual([
      {
        auth_user_fk: reactor.authId,
        body: 'harsh words',
        deleted_at: null,
        removed_by: null,
        user_fk: reactor.userId,
      },
    ])
    expect(await noticesTo('content_removed')).toHaveLength(0)
    expect(await noticesTo('content_restored')).toHaveLength(0)
    expect(
      await sql`select reversed_by_fk from public.moderation_decisions where object_type = 'comment' and object_id = ${String(id)}`,
    ).toEqual([{ reversed_by_fk: admin.userId }])
  })

  it('tells an author who already read the notice that the comment is back', async () => {
    await sql`delete from public.notifications where user_fk = ${reactor.userId}`
    const id = await removed()
    await sql`update public.notifications set read_at = now() where user_fk = ${reactor.userId}`

    await adminClient.push('moderation.undoRemoval', { id: String(id), kind: 'comment' })

    expect(await noticesTo('content_restored')).toHaveLength(1)
  })

  it('refuses an undo by anybody but the admin who removed it', async () => {
    const id = await removed()

    expect(messageOf(await maintainerClient.push('moderation.undoRemoval', { id: String(id), kind: 'comment' }))).toBe(
      'form_noPermission',
    )
    expect(messageOf(await reactorClient.push('moderation.undoRemoval', { id: String(id), kind: 'comment' }))).toBe(
      'form_noPermission',
    )
  })
})
