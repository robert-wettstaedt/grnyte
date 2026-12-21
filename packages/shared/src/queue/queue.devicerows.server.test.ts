import { createUploader, enqueue, settleShown, type QueueEntry } from '#queue/queue'
import { db, log, queueRow, rowEntries, send, sent, state, type Answer } from '#queue/queue.harness'
import { describe, expect, it } from 'vitest'

describe('an edit of a row made on the device', () => {
  type Row = { name?: string; uuid: string }
  const quiet = { apply: async () => {}, reopen: async () => undefined }
  const entries: Record<string, QueueEntry<Row>> = {
    'r.create': { ...quiet, creates: (args) => args.uuid },
    'r.delete': { ...quiet, removes: (args) => args.uuid },
    'r.update': { ...quiet, refersTo: (args) => [args.uuid], subject: (args) => `rows:${args.uuid}` },
  }
  const queue = (name: keyof typeof entries, args: Row) => enqueue(db, name, entries[name], args, 'account')
  const uploadAll = () => createUploader({ entries, send })(db)
  const refusal = { json: { message: 'nope' }, ok: false, status: 400 } as const
  const ok = { json: { data: 1 }, ok: true, status: 200 } as const

  it('is refused unsent with the create it edits', async () => {
    state.answers = [refusal, ok]
    const uuid = crypto.randomUUID()
    const create = await queue('r.create', { name: 'a', uuid })
    const edit = await queue('r.update', { name: 'b', uuid })
    const after = await log('after')

    await uploadAll()

    expect(sent.map((body) => body.id)).toEqual([create, after])
    expect(await db.get('select status, cause from write_outcomes where id = ?', [edit])).toEqual({
      cause: create,
      status: 'refused',
    })
  })

  it('is never sent when the create it edits was dropped', async () => {
    const uuid = crypto.randomUUID()
    await queue('r.create', { name: 'a', uuid })
    await queue('r.update', { name: 'b', uuid })
    await queue('r.delete', { uuid })
    const after = await log('after')

    await uploadAll()

    expect(sent.map((body) => body.id)).toEqual([after])
  })
})

describe('a row deleted before it uploaded', () => {
  const [parent, child] = [crypto.randomUUID(), crypto.randomUUID()]
  const upload = () => createUploader({ entries: rowEntries, send })(db)
  const names = () => sent.map((body) => [body.name, (body.args as { uuid: string }).uuid])

  it('takes a child restored before it along, unsent', async () => {
    await queueRow('r.create', { uuid: parent })
    await queueRow('r.create', { parent, uuid: child })
    await queueRow('r.delete', { uuid: child })
    await queueRow('r.restore', { uuid: child })
    await queueRow('r.delete', { uuid: parent })

    await upload()

    expect(names()).toEqual([])
  })
  it('comes back on an Undo with its edits, in their order', async () => {
    await queueRow('r.create', { uuid: parent })
    const edits = [await queueRow('r.update', { uuid: parent })]
    await queueRow('r.delete', { uuid: parent })
    await upload()
    await queueRow('r.restore', { uuid: parent })
    edits.push(await queueRow('r.update', { uuid: parent }))
    await queueRow('r.delete', { uuid: parent })
    await upload()
    expect(sent).toEqual([])
    const undo = await queueRow('r.restore', { uuid: parent })
    const after = await queueRow('r.update', { uuid: parent })

    await upload()

    expect(sent.map((body) => [body.name, body.id])).toEqual([
      ['r.create', undo],
      ...[...edits, after].map((id) => ['r.update', id]),
    ])
  })

  it('comes back without a child deleted before it, and with one deleted and restored', async () => {
    const [gone, back] = [crypto.randomUUID(), child]
    await queueRow('r.create', { uuid: parent })
    await queueRow('r.create', { parent, uuid: gone })
    await queueRow('r.create', { parent, uuid: back })
    await queueRow('r.delete', { uuid: gone })
    await queueRow('r.delete', { uuid: back })
    await queueRow('r.restore', { uuid: back })
    await queueRow('r.delete', { uuid: parent })
    await upload()
    await queueRow('r.restore', { uuid: parent })

    await upload()

    // `gone` and `back` each end as the device shows them; `back` was never deleted on the server.
    expect(names()).toEqual([
      ['r.create', parent],
      ['r.create', gone],
      ['r.create', back],
      ['r.delete', gone],
      ['r.restore', back],
    ])
  })
  const no: Answer = { json: { message: 'nope' }, ok: false, status: 400 }
  const ok: Answer = { json: { data: 1 }, ok: true, status: 200 }
  const refusals = () => db.getAll("select id, cause from write_outcomes where status = 'refused' order by created_at")

  /** `parent` made, edited `count` times and deleted, all dropped, then its Undo queued. */
  const undoneWith = async (count: number) => {
    await queueRow('r.create', { uuid: parent })
    const edits: string[] = []
    for (let i = 0; i < count; i++) edits.push(await queueRow('r.update', { uuid: parent }))
    await queueRow('r.delete', { uuid: parent })
    await upload()
    return { edits, undo: await queueRow('r.restore', { uuid: parent }) }
  }

  it('refuses its edits unsent under one notice when the Undo is refused', async () => {
    const { edits, undo } = await undoneWith(2)
    state.answers = [no]

    await upload()

    expect(sent.map((body) => body.id)).toEqual([undo])
    expect(await refusals()).toEqual([{ cause: null, id: undo }, ...edits.map((id) => ({ cause: undo, id }))])
  })

  it.each(['at once', 'after the upload'])('keeps the refusal a form showed %s, for its edits', async (when) => {
    const { edits, undo } = await undoneWith(1)
    state.answers = [no]
    let shown: Promise<void> | undefined
    const refused = ({ id }: { id: string }) => {
      if (id === undo && when === 'at once') shown = settleShown(db, undo, rowEntries['r.restore'], { uuid: parent })
    }

    await createUploader({ entries: rowEntries, refused, send })(db)
    await (shown ?? settleShown(db, undo, rowEntries['r.restore'], { uuid: parent }))

    expect(await refusals()).toEqual([
      { cause: null, id: undo },
      { cause: undo, id: edits[0] },
    ])
  })

  describe('and undone alone, after the row it was made under was deleted', () => {
    const under = crypto.randomUUID()
    const needsParent: Answer = { json: { message: 'no parent' }, ok: false, status: 400 }
    /** `child` made under `parent` with an edit and a deleted row of its own, both deleted, then only `child` undone and edited. */
    const childUndone = async (between: boolean) => {
      await queueRow('r.create', { uuid: parent })
      await queueRow('r.update', { uuid: parent })
      await queueRow('r.create', { parent, uuid: child })
      const lost = [await queueRow('r.update', { uuid: child })]
      lost.push(await queueRow('r.create', { parent: child, uuid: under }))
      lost.push(await queueRow('r.update', { uuid: under }))
      lost.push(await queueRow('r.delete', { uuid: under }))
      await queueRow('r.delete', { uuid: child })
      await queueRow('r.delete', { uuid: parent })
      if (between) await upload()
      const undo = await queueRow('r.restore', { uuid: child })
      lost.push(await queueRow('r.update', { uuid: child }))
      return { lost, undo }
    }

    /** `child`, with `row` under it, dropped with `parent` and then undone, not uploaded yet. */
    const childBack = async (row?: string) => {
      await queueRow('r.create', { uuid: parent })
      await queueRow('r.create', { parent, uuid: child })
      if (row != null) await queueRow('r.create', { parent: child, uuid: row })
      await queueRow('r.delete', { uuid: parent })
      await upload()
      await queueRow('r.restore', { uuid: child })
    }

    it.each([true, false])('is refused with all it carried under one notice (uploaded before: %s)', async (between) => {
      const { lost, undo } = await childUndone(between)
      state.answers = [needsParent]

      await upload()

      expect(names()).toEqual([['r.create', child]])
      expect(await refusals()).toEqual([{ cause: null, id: undo }, ...lost.map((id) => ({ cause: undo, id }))])
    })

    it('leaves the other row to its own Undo', async () => {
      await childUndone(true)
      state.answers = [needsParent, ok]
      await upload()
      sent.length = 0
      await queueRow('r.restore', { uuid: parent })

      await upload()

      expect(names()).toEqual([
        ['r.create', parent],
        ['r.update', parent],
      ])
    })

    it.each([
      ['itself', child],
      ['a row under it', under],
    ])('does not send a move that changed an uploaded row through %s after a newer one', async (_, into) => {
      const moved = crypto.randomUUID()
      await childBack(under)
      // An uploaded row moved in and out again: only the first names the new row.
      await queueRow('r.both', { parent: moved, uuid: into })
      await queueRow('r.save', { uuid: moved })
      await queueRow('r.restore', { uuid: parent })
      state.answers = [needsParent, ok]

      await upload()

      expect(names()).toEqual([
        ['r.create', child],
        ['r.save', moved],
        ['r.create', parent],
      ])
    })

    it('goes out with the other row when an uploaded row is moved in after both came back', async () => {
      await childBack()
      await queueRow('r.restore', { uuid: parent })
      await queueRow('r.both', { parent: crypto.randomUUID(), uuid: child })

      await upload()

      expect(names().map(([name]) => name)).toEqual(['r.create', 'r.create', 'r.restore', 'r.both'])
    })

    it('goes out with the other row when a write between the two Undos changed only rows dropped with them', async () => {
      await childBack(under)
      await queueRow('r.both', { parent: under, uuid: child })
      await queueRow('r.restore', { uuid: parent })

      await upload()

      expect(names().slice(0, 3)).toEqual([
        ['r.create', parent],
        ['r.create', child],
        ['r.create', under],
      ])
      expect(names()).toContainEqual(['r.both', child])
    })

    it('is sent when it was moved out before the other row was undone and deleted again', async () => {
      await childBack()
      await queueRow('r.both', { uuid: child })
      await queueRow('r.restore', { uuid: parent })
      await queueRow('r.delete', { uuid: parent })

      await upload()

      expect(names()).toEqual([
        ['r.create', parent],
        ['r.create', child],
        ['r.restore', child],
        ['r.both', child],
        ['r.delete', parent],
      ])
    })

    it('stays deleted when it is deleted again and only the other row is undone', async () => {
      await childUndone(true)
      await queueRow('r.delete', { uuid: child })
      await upload()
      await queueRow('r.restore', { uuid: parent })

      await upload()

      expect(names()).toEqual([
        ['r.create', parent],
        ['r.update', parent],
      ])
    })

    it('comes back with the other row when that is undone behind it', async () => {
      await childUndone(true)
      await queueRow('r.restore', { uuid: parent })
      state.answers = [ok]

      await upload()

      expect(await refusals()).toEqual([])
      expect(names().slice(0, 4)).toEqual([
        ['r.create', parent],
        ['r.update', parent],
        ['r.create', child],
        ['r.update', child],
      ])
      expect(names()).not.toContainEqual(['r.delete', child])
    })
  })

  it('forgets the refusal of a create a form showed, with what needed it', async () => {
    const create = await queueRow('r.create', { uuid: parent })
    await queueRow('r.create', { parent, uuid: child })
    state.answers = [no]
    await upload()
    expect(await refusals()).toHaveLength(2)

    await settleShown(db, create, rowEntries['r.create'], { uuid: parent })

    expect(await refusals()).toEqual([])
  })

  it('forgets the refusal a form showed when nothing goes down with it', async () => {
    const { undo } = await undoneWith(0)
    state.answers = [no]
    await upload()

    await settleShown(db, undo, rowEntries['r.restore'], { uuid: parent })

    expect(await refusals()).toEqual([])
  })

  it('goes on where an Undo was cut off, a refused child still taking its own along', async () => {
    const [grandchild, sibling] = [crypto.randomUUID(), crypto.randomUUID()]
    await queueRow('r.create', { uuid: parent })
    const first = await queueRow('r.create', { parent, uuid: child })
    const edit = await queueRow('r.update', { uuid: parent })
    const under = await queueRow('r.create', { parent: child, uuid: grandchild })
    const last = await queueRow('r.create', { parent, uuid: sibling })
    await queueRow('r.delete', { uuid: parent })
    await upload()
    const undo = await queueRow('r.restore', { uuid: parent })
    state.answers = [ok, no, undefined, ok]
    await expect(upload()).rejects.toThrow()
    expect(sent.map((body) => body.id)).toEqual([undo, first, edit])

    await upload()

    // The root's create goes again under its first write id; the server answers it as before.
    expect(sent.slice(3).map((body) => body.id)).toEqual([undo, edit, last])
    expect(await refusals()).toEqual([
      { cause: null, id: first },
      { cause: first, id: under },
    ])
  })

  it('sends no answered write again after it was cut off', async () => {
    const { edits, undo } = await undoneWith(2)
    state.answers = [ok, ok, undefined, ok]
    await expect(upload()).rejects.toThrow()

    await upload()

    expect(sent.slice(3).map((body) => body.id)).toEqual([undo, edits[1]])
  })

  it('finishes a refused Undo the app closed on, sending nothing', async () => {
    const { edits, undo } = await undoneWith(1)
    await db.execute(`update queued_rows set state = 'refused', root = ? where id = ?`, [undo, parent])
    await db.execute(
      `insert into write_outcomes (id, name, args, status, message) values (?, 'r.create', '{}', 'refused', 'nope')`,
      [undo],
    )

    await upload()

    expect(sent).toEqual([])
    expect(await refusals()).toEqual([
      { cause: null, id: undo },
      { cause: undo, id: edits[0] },
    ])
  })

  it('keeps its move for its own Undo when only the row it was moved to is undone', async () => {
    const other = crypto.randomUUID()
    await queueRow('r.create', { uuid: parent })
    await queueRow('r.create', { uuid: other })
    await queueRow('r.link', { parent: other, uuid: parent })
    await queueRow('r.delete', { uuid: parent })
    await queueRow('r.delete', { uuid: other })
    await upload()
    await queueRow('r.restore', { uuid: other })
    await upload()
    expect(names()).toEqual([['r.create', other]])

    await queueRow('r.restore', { uuid: parent })
    await upload()

    expect(names().slice(1)).toEqual([
      ['r.create', parent],
      ['r.link', parent],
    ])
  })

  it.each([[[ok]], [[ok, undefined, ok]]])('brings back what a build before kept, parents first', async (answers) => {
    // That build kept only the creates, in `queued_rows`; `a` < `b`, so by id the child would come first.
    const [below, above] = ['a', 'b'].map((c) => c.repeat(8) + parent.slice(8))
    const rows = [
      [parent, { uuid: parent }],
      [below, { parent: above, uuid: below }],
      [above, { parent, uuid: above }],
    ] as const
    for (const [id, args] of rows) {
      await db.execute(
        `insert into queued_rows (id, state, root, name, args, created_at) values (?, 'dropped', ?, 'r.create', ?, ?)`,
        [id, parent, JSON.stringify(args), new Date().toISOString()],
      )
    }
    await queueRow('r.restore', { uuid: parent })
    state.answers = [...answers]
    if (answers.length > 1) await expect(upload()).rejects.toThrow()
    const cut = sent.length

    await upload()

    const all = [parent, above, below].map((uuid) => ['r.create', uuid])
    expect(names().slice(cut)).toEqual(all)
  })

  it.each([
    ['an uploaded row', [['r.both', { parent: crypto.randomUUID(), uuid: parent }]]],
    [
      'a row made under it',
      [
        ['r.create', { parent, uuid: child }],
        ['r.both', { uuid: child }],
      ],
    ],
  ] as const)('is sent when a write naming it changed %s', async (_, writes) => {
    await queueRow('r.create', { uuid: parent })
    for (const [name, args] of writes) await queueRow(name, args)
    await queueRow('r.delete', { uuid: parent })

    await upload()

    expect(names()).toEqual([
      ['r.create', parent],
      ...writes.map(([name, args]) => [name, args.uuid]),
      ['r.delete', parent],
    ])
  })

  it('is dropped with a write that changed it alone, whatever unrelated rows changed', async () => {
    await queueRow('r.create', { uuid: parent })
    await queueRow('r.both', { uuid: parent })
    await queueRow('r.create', { uuid: child })
    await queueRow('r.both', { uuid: child })
    await queueRow('r.delete', { uuid: parent })

    await upload()

    expect(names()).toEqual([
      ['r.create', child],
      ['r.both', child],
    ])
  })

  it('is sent on its Undo when a write changed a row dropped with it, though deleted again', async () => {
    await queueRow('r.create', { uuid: parent })
    await queueRow('r.create', { parent, uuid: child })
    await queueRow('r.delete', { uuid: parent })
    await upload()
    expect(names()).toEqual([])
    await queueRow('r.restore', { uuid: parent })
    await queueRow('r.both', { uuid: child })
    await queueRow('r.delete', { uuid: parent })

    await upload()

    expect(names()).toEqual([
      ['r.create', parent],
      ['r.create', child],
      ['r.both', child],
      ['r.delete', parent],
    ])
  })

  it('is forgotten with what it carried once a day has passed', async () => {
    const kept = async () =>
      (await db.getAll('select id from queued_rows union all select id from dropped_writes')).length
    await queueRow('r.create', { uuid: parent })
    await queueRow('r.update', { uuid: parent })
    await queueRow('r.delete', { uuid: parent })
    await upload()
    expect(await kept()).toBe(2)
    await db.execute(`update queued_rows set created_at = '2000-01-01T00:00:00.000Z'`)

    await upload()

    expect(await kept()).toBe(0)
  })
})
