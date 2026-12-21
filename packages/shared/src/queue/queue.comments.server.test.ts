import { deleteCommentQueue, postCommentQueue, restoreCommentQueue } from '#entities/feed/reaction/queue'
import { createUploader, enqueue, type QueueEntry } from '#queue/queue'
import { db, log, queued, reopen, send, sent, state } from '#queue/queue.harness'
import { sharedQueueable } from '#queue/queueable'
import { beforeEach, describe, expect, it } from 'vitest'

describe('rows created on the device', () => {
  type Comment = { body?: string; commentId?: string; parentId?: string; uuid?: string }
  const quiet = { apply: async () => {}, reopen: async () => undefined }
  const entries: Record<string, QueueEntry<Comment>> = {
    'c.delete': { ...quiet, removes: (args) => args.commentId },
    'c.plain': quiet,
    'c.post': {
      ...quiet,
      creates: (args) => args.uuid,
      refersTo: (args) => (args.parentId == null ? undefined : [args.parentId]),
    },
    'c.restore': { ...quiet, restores: (args) => args.commentId },
  }
  const queue = (name: keyof typeof entries, args: Comment) => enqueue(db, name, entries[name], args, 'account')
  const post = (body: string, parentId?: string) => {
    const uuid = crypto.randomUUID()
    return { id: queue('c.post', { body, parentId, uuid }), uuid }
  }
  const uploadAll = () => createUploader({ entries, send })(db)
  /** Posted and deleted before it uploaded, so the upload drops it. */
  const dropped = async (body: string) => {
    const args = { body, uuid: crypto.randomUUID() }
    await queue('c.post', args)
    await queue('c.delete', { commentId: args.uuid })
    await uploadAll()
    return args
  }
  const sentNames = () =>
    sent.map((body) => [body.name, (body.args as Comment).uuid ?? (body.args as Comment).commentId])

  it('never sends a comment written and deleted before it uploaded, nor its delete', async () => {
    const { id, uuid } = post('gone')
    await id
    await queue('c.delete', { commentId: uuid })
    const other = await post('unrelated').id
    const kept = await log('after')

    await uploadAll()

    expect(sent.map((body) => body.id)).toEqual([other, kept])
    expect(await queued()).toBe(0)
  })

  it('sends everything when a reply to the deleted comment waits', async () => {
    const root = post('root')
    await root.id
    await post('reply', root.uuid).id
    await queue('c.delete', { commentId: root.uuid })

    await uploadAll()

    expect(sentNames()).toEqual([
      ['c.post', root.uuid],
      ['c.post', expect.any(String)],
      ['c.delete', root.uuid],
    ])
  })

  it('sends the delete of a comment that already uploaded', async () => {
    const { id, uuid } = post('up')
    await id
    await uploadAll()
    await queue('c.delete', { commentId: uuid })

    await uploadAll()

    expect(sentNames()).toEqual([
      ['c.post', uuid],
      ['c.delete', uuid],
    ])
  })

  it('sends the delete and Undo of an uploaded comment with other writes queued behind each', async () => {
    const { id, uuid } = post('up')
    await id
    await uploadAll()
    await queue('c.delete', { commentId: uuid })
    await queue('c.plain', {})
    await uploadAll()
    await queue('c.restore', { commentId: uuid })
    await queue('c.plain', {})

    await uploadAll()

    expect(sent.map((body) => body.name)).toEqual(['c.post', 'c.delete', 'c.plain', 'c.restore', 'c.plain'])
  })

  it('sends nothing for a dropped comment undone and deleted again before upload', async () => {
    const args = await dropped('twice')
    await queue('c.restore', { commentId: args.uuid })
    await queue('c.delete', { commentId: args.uuid })

    await uploadAll()

    expect(sent).toEqual([])
  })

  it('resends an Undo gone out as its create, and then the delete queued while it waited', async () => {
    state.answers = [undefined, { json: { data: 1 }, ok: true, status: 200 }]
    const args = await dropped('retried')
    await queue('c.restore', { commentId: args.uuid })
    await expect(uploadAll()).rejects.toThrow()
    await queue('c.delete', { commentId: args.uuid })

    await uploadAll()

    expect(sentNames()).toEqual([
      ['c.post', args.uuid],
      ['c.post', args.uuid],
      ['c.delete', args.uuid],
    ])
  })

  it('refuses a reply with the refused Undo it answers, unsent', async () => {
    state.answers = [{ json: { message: 'x' }, ok: false, status: 400 }]
    const args = await dropped('refused undo')
    await queue('c.restore', { commentId: args.uuid })
    await post('reply', args.uuid).id

    await uploadAll()

    expect(sentNames()).toEqual([['c.post', args.uuid]])
  })

  it('sends a comment deleted and undone before upload once, without the pair', async () => {
    const { id, uuid } = post('undone')
    await id
    await queue('c.delete', { commentId: uuid })
    await queue('c.restore', { commentId: uuid })

    await uploadAll()

    expect(sentNames()).toEqual([
      ['c.post', uuid],
      ['c.restore', uuid],
    ])
  })

  it('sends both a create tried without an answer and its later delete', async () => {
    state.answers = [undefined, { json: { data: 1 }, ok: true, status: 200 }]
    const { id, uuid } = post('unanswered')
    await id
    await expect(uploadAll()).rejects.toThrow()
    await queue('c.delete', { commentId: uuid })

    await uploadAll()

    expect(sentNames()).toEqual([
      ['c.post', uuid],
      ['c.post', uuid],
      ['c.delete', uuid],
    ])
  })

  it('keeps a drop across a held write and a reopened database', async () => {
    state.answers = [
      { ok: false, status: 500 },
      { json: { data: 1 }, ok: true, status: 200 },
    ]
    const { id, uuid } = post('dropped')
    await id
    const held = await log('held')
    await queue('c.delete', { commentId: uuid })
    await expect(uploadAll()).rejects.toThrow()

    await reopen()
    await uploadAll()

    expect(sent.map((body) => body.id)).toEqual([held, held])
    expect(await queued()).toBe(0)
  })

  it('sends one create for an Undo after the drop, a day on, as long as the restore waits', async () => {
    const args = await dropped('back')
    const restore = await queue('c.restore', { commentId: args.uuid })
    await db.execute('update queued_rows set created_at = ?', [new Date(Date.now() - 2 * 86_400_000).toISOString()])

    await uploadAll()

    expect(sent).toEqual([{ args, id: restore, name: 'c.post' }])
  })

  it('skips the delete waiting behind a held write once undone, sending one create', async () => {
    state.answers = [undefined, { json: { data: 1 }, ok: true, status: 200 }]
    const { id, uuid } = post('waits')
    await id
    const held = await log('held')
    await queue('c.delete', { commentId: uuid })
    await expect(uploadAll()).rejects.toThrow()
    const restore = await queue('c.restore', { commentId: uuid })

    await uploadAll()

    expect(sent.map((body) => [body.id, body.name])).toEqual([
      [held, 'ascents.create'],
      [held, 'ascents.create'],
      [restore, 'c.post'],
    ])
  })

  it('resends an Undo going out as its create as that create, and keeps its refusal with the text', async () => {
    state.answers = [undefined, { json: { message: 'x' }, ok: false, status: 400 }]
    const args = await dropped('text kept')
    const restore = await queue('c.restore', { commentId: args.uuid })
    await expect(uploadAll()).rejects.toThrow()

    await uploadAll()

    expect(sent).toEqual([
      { args, id: restore, name: 'c.post' },
      { args, id: restore, name: 'c.post' },
    ])
    expect(await db.getAll('select name, args, status from write_outcomes where id = ?', [restore])).toEqual([
      { args: JSON.stringify(args), name: 'c.post', status: 'refused' },
    ])
  })

  describe('a refused create', () => {
    const refusal = { json: { message: 'nope' }, ok: false, status: 400 } as const
    const ok = { json: { data: 1 }, ok: true, status: 200 } as const
    const causes = async () =>
      db.getAll<{ cause: null | string; id: string; status: string }>(
        'select id, status, cause from write_outcomes order by created_at, id',
      )

    it('takes its replies, their replies and their deletes with it, unsent, under one root', async () => {
      state.answers = [refusal, ok]
      const root = post('root')
      const rootId = await root.id
      const reply = post('reply', root.uuid)
      const replyId = await reply.id
      const deep = await post('deeper', reply.uuid).id
      const remove = await queue('c.delete', { commentId: reply.uuid })
      const unrelated = await log('unrelated')

      await uploadAll()

      expect(sent.map((body) => body.id)).toEqual([rootId, unrelated])
      expect(Object.fromEntries((await causes()).map((row) => [row.id, [row.status, row.cause]]))).toMatchObject({
        [deep]: ['refused', rootId],
        [remove]: ['refused', rootId],
        [replyId]: ['refused', rootId],
        [rootId]: ['refused', null],
      })
    })

    /** A refused root, a write held behind it, then a reply to the root: the pass stops between the two. */
    const heldBetween = async () => {
      state.answers = [refusal, undefined, ok]
      const root = post('root')
      const rootId = await root.id
      const held = await log('held')
      const reply = await post('reply', root.uuid).id
      await expect(uploadAll()).rejects.toThrow()
      return { held, reply, rootId }
    }

    it('still refuses a dependent after the database reopens', async () => {
      const { held, reply, rootId } = await heldBetween()
      await reopen()

      await uploadAll()

      expect(sent.map((body) => body.id)).toEqual([rootId, held, held])
      expect((await causes()).find((row) => row.id === reply)).toMatchObject({ cause: rootId, status: 'refused' })
    })

    it('refuses a dependent behind a refusal an online form already settled', async () => {
      const { held, reply, rootId } = await heldBetween()
      await db.execute('delete from write_outcomes where id = ?', [rootId])

      await uploadAll()

      expect(Object.fromEntries((await causes()).map((row) => [row.id, row.cause]))).toEqual({
        [held]: null,
        [reply]: rootId,
      })
    })
  })
})

describe('the comment entries', () => {
  const AUTH = '22222222-2222-4222-8222-222222222222'
  const comment = (id: string) =>
    db.getOptional<Record<string, unknown>>(
      'select body, deleted_at, parent_fk, pending, region_fk, removed_by, user_fk from reactions where id = ?',
      [id],
    )
  const postIt = (args: { body: string; parentId?: number | string; uuid: string }) =>
    enqueue(db, 'reactions.postComment', postCommentQueue, { eventId: 3, ...args }, AUTH)

  beforeEach(async () => {
    await db.execute('insert into users (id, nid, auth_user_fk) values (?, 4, ?)', ['4', AUTH])
    await db.execute(`insert into events (id, nid, region_fk) values ('3', 3, 2)`)
  })

  it('shows a posted comment at once, marked, by the member, in the event region', async () => {
    const uuid = crypto.randomUUID()
    await postIt({ body: '  hello  ', uuid })

    expect(await comment(uuid)).toEqual({
      body: 'hello',
      deleted_at: null,
      parent_fk: null,
      pending: 1,
      region_fk: 2,
      removed_by: null,
      user_fk: 4,
    })
  })

  it('files a reply to a reply under the comment that reply answers, by serial or device id', async () => {
    await db.execute(`insert into reactions (id, nid, parent_fk, type) values ('synced', 10, 9, 'comment')`)
    const root = crypto.randomUUID()
    await postIt({ body: 'root', uuid: root })
    const reply = crypto.randomUUID()
    await postIt({ body: 'reply', parentId: root, uuid: reply })
    const deeper = crypto.randomUUID()
    await postIt({ body: 'deeper', parentId: reply, uuid: deeper })
    const toSynced = crypto.randomUUID()
    await postIt({ body: 'to synced', parentId: 10, uuid: toSynced })

    const rootNid = (await db.get<{ nid: number }>('select nid from reactions where id = ?', [root])).nid
    expect((await comment(reply))?.parent_fk).toBe(rootNid)
    expect((await comment(deeper))?.parent_fk).toBe(rootNid)
    expect((await comment(toSynced))?.parent_fk).toBe(9)
  })

  it('deletes as the author and puts the author back on an Undo, marked until the server answers', async () => {
    await db.execute(
      `insert into reactions (id, uuid, nid, body, type, user_fk) values ('u1', 'u1', 11, '…', 'comment', null)`,
    )
    await enqueue(db, 'reactions.deleteComment', deleteCommentQueue, { commentId: 11 }, AUTH)
    expect(await comment('u1')).toMatchObject({ removed_by: 'author' })
    expect((await comment('u1'))?.deleted_at).not.toBeNull()

    await enqueue(db, 'reactions.restoreComment', restoreCommentQueue, { commentId: 11 }, AUTH)
    expect(await comment('u1')).toMatchObject({ deleted_at: null, pending: 1, removed_by: null, user_fk: 4 })
  })

  it('brings back a comment dropped before upload as it was posted', async () => {
    const uuid = crypto.randomUUID()
    await postIt({ body: 'back again', uuid })
    await enqueue(db, 'reactions.deleteComment', deleteCommentQueue, { commentId: uuid }, AUTH)
    await createUploader({ entries: sharedQueueable, send })(db)
    // The checkpoint after the drop takes the never-uploaded row away.
    await db.execute('delete from reactions where id = ?', [uuid])

    await enqueue(db, 'reactions.restoreComment', restoreCommentQueue, { commentId: uuid }, AUTH)

    expect(await comment(uuid)).toMatchObject({ body: 'back again', deleted_at: null, pending: 1, user_fk: 4 })
  })

  it('brings back a dropped comment still shown before the checkpoint, once', async () => {
    const uuid = crypto.randomUUID()
    await postIt({ body: 'still here', uuid })
    await enqueue(db, 'reactions.deleteComment', deleteCommentQueue, { commentId: uuid }, AUTH)
    await createUploader({ entries: sharedQueueable, send })(db)

    await enqueue(db, 'reactions.restoreComment', restoreCommentQueue, { commentId: uuid }, AUTH)

    expect(await db.getAll('select body, deleted_at, pending from reactions where id = ?', [uuid])).toEqual([
      { body: 'still here', deleted_at: null, pending: 1 },
    ])
  })

  it('names the rows each intent creates, answers and acts on, by device id only', async () => {
    const uuid = crypto.randomUUID()
    const parent = crypto.randomUUID()
    expect(postCommentQueue.creates?.({ body: 'x', eventId: 3, parentId: parent, uuid })).toBe(uuid)
    expect(postCommentQueue.refersTo?.({ body: 'x', eventId: 3, parentId: parent, uuid })).toEqual([parent])
    expect(postCommentQueue.refersTo?.({ body: 'x', eventId: 3, parentId: 10, uuid })).toBeUndefined()
    expect(deleteCommentQueue.removes?.({ commentId: uuid })).toBe(uuid)
    expect(deleteCommentQueue.removes?.({ commentId: 11 })).toBeUndefined()
    expect(restoreCommentQueue.restores?.({ commentId: uuid })).toBe(uuid)
    expect(postCommentQueue.text?.({ body: 'words', eventId: 3, uuid })).toBe('words')
  })

  it('posts a draft sent twice as one row, never under a serial, also in an event the device does not hold', async () => {
    const uuid = crypto.randomUUID()
    await enqueue(db, 'reactions.postComment', postCommentQueue, { body: 'once', eventId: 5, uuid }, AUTH)
    await enqueue(db, 'reactions.postComment', postCommentQueue, { body: 'once', eventId: 5, uuid }, AUTH)

    expect(await db.getAll('select nid < 0 as device, region_fk from reactions where id = ?', [uuid])).toEqual([
      { device: 1, region_fk: null },
    ])
  })

  it('files a reply to a comment the device does not hold under its serial, and ignores an Undo of one', async () => {
    const uuid = crypto.randomUUID()
    await postIt({ body: 'to elsewhere', parentId: 99, uuid })
    await enqueue(db, 'reactions.restoreComment', restoreCommentQueue, { commentId: 98 }, AUTH)

    expect((await comment(uuid))?.parent_fk).toBe(99)
    expect(await db.getAll('select 1 from reactions where nid = 98')).toEqual([])
  })

  it('reopens the event page while the event is on the device', async () => {
    const args = { body: 'x', eventId: 3, uuid: crypto.randomUUID() }
    expect(await postCommentQueue.reopen(args, db)).toBe('/events/3')
    expect(await postCommentQueue.reopen({ ...args, eventId: 5 }, db)).toBeUndefined()
  })
})
