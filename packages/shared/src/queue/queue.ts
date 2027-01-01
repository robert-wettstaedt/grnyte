import type { AbstractPowerSyncDatabase, Transaction } from '@powersync/common'
import { formError } from '#forms/formError'
import { DAY_MS } from '#i18n/relativeTime'
import { placedSubject, subjectKey, type SubjectTable } from '#queue/keys'
import { isEmptiedBy } from '#queue/removedRows'

/** Who last changed a field a refusal names, and when; null where no logged change says. */
export type Conflict = { at: null | string; by: null | number; field: string; line?: number }

/** How a mutator joins the queue. */
export interface QueueEntry<Args> {
  /** The optimistic local write, in the same transaction as the intent, as the signed-in `account` (auth id). */
  apply(tx: Transaction, args: Args, account: string): Promise<void>
  /** A delete that takes the rows made under its row, so their queued creates are dropped with it. */
  cascades?: true
  /** The rows it changes, on a write that can change several or take a row out of its parent: naming a row deleted
   *  before upload, it still has to reach the others. */
  changes?(args: Args): (number | string)[]
  /** The device-made row this intent creates, by uuid. */
  creates?(args: Args): string | undefined
  /** What a refusal names, read from the device, or nothing when it is gone. */
  describe?(args: Args, db: AbstractPowerSyncDatabase): Promise<Subject | undefined>
  /** A create refused with its dependents keeps them all until it is saved again or discarded. */
  keepsGroup?: true
  /** The parents it takes its rows from, as the device showed them. */
  leaves?(args: Args): unknown[]
  /** The rows it places (`placeKey`): a move, merge or reorder. Once one is refused, the later ones queued on any of
   *  them are refused unsent; plain edits of those rows still go. */
  places?(args: Args): string[] | undefined
  /** The device-made rows it needs, such as a reply's parent or an edit's own row; a delete or restore names its row below. */
  refersTo?(args: Args): string[] | undefined
  /** The row it deletes. */
  removes?(args: Args): string | undefined
  /** The form a refusal reopens, or nothing when its subject is no longer on the device. `field` is the one the
   *  refusal names. */
  reopen(args: Args, db: AbstractPowerSyncDatabase, field?: null | string): Promise<string | undefined>
  /** The row it brings back. */
  restores?(args: Args): string | undefined
  /** The entity it edits (`routes:<id>`): once one edit of it is refused, the later ones queued are refused unsent. */
  subject?(args: Args): string | undefined
  /** The words a refusal gives back to copy, when the write carried any. */
  text?(args: Args): string | undefined
  /** The write id of the queued move it takes back: never sent, that move is skipped. */
  undoes?(args: Args): string | undefined
}

/** How a write ended; `cause` is the write whose refusal refused it. */
type Ended = Outcome & { cause?: string }

/** An intent as queued: its write id, mutator name and JSON args. */
type Intent = { args: string; id: string; name: string }

type QueuedRow = {
  args: string
  name: string
  root: string
  state: 'dropped' | 'refused' | 'sent'
  through: null | number
}
/** The name and description an edit changed, to copy once its subject is gone. */
export function editedWords(args: { description?: null | string; name?: string; was?: object }): string | undefined {
  const was = args.was ?? {}
  const words = ['name' in was ? args.name : undefined, 'description' in was ? args.description : undefined].filter(
    (text) => !!text,
  )
  return words.length > 0 ? words.join('\n\n') : undefined
}

/** The intents not sent yet, oldest first, read from PowerSync's own upload table. */
export async function queuedIntents(db: AbstractPowerSyncDatabase): Promise<Intent[]> {
  const rows = await db.getAll<{ data: string }>(
    `select data from ps_crud where data ->> '$.type' = 'mutations' order by id`,
  )
  return rows.map(({ data }) => {
    const op = JSON.parse(data) as { data?: { args?: unknown; name?: unknown }; id?: unknown }
    const { args, name } = op.data ?? {}
    // A PowerSync upgrade that reshapes this row must fail loudly, not decide drops on nothing.
    if (typeof op.id !== 'string' || typeof name !== 'string' || typeof args !== 'string') {
      throw new Error('[queue] unexpected ps_crud row')
    }
    return { args, id: op.id, name }
  })
}

/** The rows the queued writes name: an edit's subject, the uuid a create names, and what a move places. */
export async function queuedSubjects(
  db: AbstractPowerSyncDatabase,
  entries: Record<string, QueueEntry<never>>,
): Promise<string[]> {
  return (await queuedIntents(db)).flatMap((intent) => subjectsOf(hooksOf(entries, intent)))
}

const subjectsOf = ({ creates, places, subject }: Hooks): string[] =>
  [subject, creates, ...(places ?? []).map(placedSubject)].filter((name) => name != null)

/** The rows that refused writes left with their values, named as `queuedSubjects` does: of use only while one is `pending`. */
export async function refusedSubjects(db: AbstractPowerSyncDatabase): Promise<string[]> {
  return (await db.getAll<{ id: string }>('select id from refused_rows')).map(({ id }) => id)
}

const now = () => new Date().toISOString()
/** Answers a later send can change: a rate limit, a token that may be renewed. */
const HOLD = new Set([401, 429])
/** Without a cap one failing write holds every later one and, with no checkpoint while any is queued, every read. */
const MAX_FAILURES = 3

export type Outcome = {
  /** `Conflict[]` as JSON, on a conflict. */
  conflicts?: null | string
  data?: null | string
  field?: null | string
  message?: null | string
  status: 'applied' | 'refused'
}

/** A queued write the server refused after its form had finished, until dismissed. */
export interface Refusal {
  args: string
  /** Who changed each conflicting field or line, and when. */
  conflicts?: Conflict[]
  /** A kept create group: how many writes wait with it. */
  dependents?: number
  /** The field the refusal names, marked when its form reopens. */
  field?: null | string
  /** The form to reopen with these values, while its subject is still on the device. */
  href?: string
  id: string
  message: null | string
  name: string
  /** What it was about, while that is still on the device. */
  subject?: Subject
  /** Its words and those of the writes refused with it, in order. */
  text?: string
  /** An edit group's args, oldest first: a restore lays every one's changes on the device's row. */
  writes?: string[]
}

/** An answer of the write route; `undefined` when none arrived. */
export type Sender = (body: string) => Promise<
  | undefined
  | {
      json?: {
        conflicts?: Conflict[]
        data?: unknown
        error?: { code?: string; minVersion?: string }
        field?: null | string
        message?: string
      }
      ok: boolean
      status: number
    }
>

/** What a refused write was about: the entity's kind and name, and what the write did to it. */
export type Subject = {
  kind: 'area' | 'ascent' | 'block' | 'route' | 'sector'
  /** As stored: the app words an empty one. */
  name: string
  /** A block's place in its sector, which names one without a name. */
  order?: number
  /** The entity page that shows it (`blocks:3` for a topo's lines). */
  page: string
  what: 'ascent' | 'comment' | 'create' | 'edit' | 'lines' | 'merge' | 'move' | 'reorder'
}

type Hooks = ReturnType<typeof hooksOf>
/** What the server answered write `id`, once it arrives within `ms`; `undefined` past that. Any tab may upload, so
 *  the answer is read from the table, not from the uploader. */
export async function answerOf(db: AbstractPowerSyncDatabase, id: string, ms: number): Promise<Outcome | undefined> {
  const read = () =>
    db.getOptional<Outcome>('select status, data, message, field, conflicts from write_outcomes where id = ?', [id])
  const stop = new AbortController()
  const timer = setTimeout(() => stop.abort(), ms)
  let changed = () => {}
  stop.signal.addEventListener('abort', () => changed())
  // Listening before the first read, so an answer kept while it runs is not missed.
  db.onChange({ onChange: () => changed() }, { signal: stop.signal, tables: ['write_outcomes'] })
  try {
    while (!stop.signal.aborted) {
      const next = new Promise<void>((resolve) => (changed = resolve))
      const found = await read()
      if (found != null) return found
      await next
    }
    return undefined
  } catch {
    return undefined
  } finally {
    clearTimeout(timer)
    stop.abort()
  }
}

/** The connector's `uploadData`: sends each queued intent in order and keeps what the server answered. Rows
 *  created on the device bend that order, by the exceptions in CONTEXT.md **intent**. */
export function createUploader({
  applied,
  entries,
  outdated,
  refused,
  send,
}: {
  applied?: () => void
  entries: Record<string, QueueEntry<never>>
  outdated?: (minVersion: string | undefined) => void
  /** Told once of each write that ended refused, unsent ones too, after its answer is stored: never when the app closes
   *  between the two. Not awaited: an asynchronous one handles its own errors. */
  refused?: (intent: Intent, outcome: Outcome) => void
  send: Sender
}) {
  /** Uploads in a row an intent ended on a 500: the handler failing, which a resend repeats. In memory: a reload
   *  costs three more sends. */
  const failures = new Map<string, number>()
  let tooOld = false
  const hooks = (intent: Intent) => hooksOf(entries, intent)

  /** Stores how a write ended. A refusal marks the write and `rows` in the same step, so a retry never sends it again,
   *  and names the rows that keep its values. */
  const end = async (db: AbstractPowerSyncDatabase, ended: Ended & Intent, rows: string[] = []) => {
    const { args, cause, id, name, ...outcome } = ended
    const refusal = outcome.status === 'refused'
    await db.writeTransaction(async (tx) => {
      await keep(tx, ended)
      if (!refusal) return
      for (const row of [id, ...rows]) await mark(tx, row, 'refused', cause ?? id, ended)
      for (const subject of subjectsOf(hooks(ended))) {
        await tx.execute('insert or replace into refused_rows (id, created_at) values (?, ?)', [subject, now()])
      }
    })
    if (!refusal) return
    try {
      refused?.({ args, id, name }, outcome)
    } catch {
      // Thrown on, it would hold every later write; the refusal is stored.
    }
  }

  /** Sends one intent and keeps the answer, a refusal with its mark on `rows`; throws while the answer may still change. */
  const deliver = async (db: AbstractPowerSyncDatabase, { args, id, name }: Intent, rows?: string[]) => {
    const answer = await send(JSON.stringify({ args: JSON.parse(args), id, name }))
    if (answer?.json?.error?.code === 'app_update_required') {
      tooOld = true
      outdated?.(answer.json.error.minVersion)
      throw new Error(`[queue] ${name} held for an app update`)
    }
    const failed = answer?.status === 500 ? (failures.get(id) ?? 0) + 1 : 0
    failures.set(id, failed)
    // Thrown, PowerSync sends this transaction again after a while, and everything behind it waits.
    if (held(answer, failed)) throw new Error(`[queue] ${name} not delivered`)
    failures.delete(id)
    await end(db, { args, id, name, ...outcomeOf(answer, failed > 0) }, rows)
    return answer.ok
  }

  /** Sends the create of device row `uuid`, marking the row sent and, on a refusal, refused. */
  const sendCreate = async (db: AbstractPowerSyncDatabase, uuid: string, create: Intent) => {
    await mark(db, uuid, 'sent', create.id, create)
    return deliver(db, create, [uuid])
  }

  /** Uploads what was dropped with row `root`, in order, once its Undo sent it. Each leaves the table only after its
   *  answer, so an interrupted Undo goes on there; what a refused row carried is refused by the rules of `upload`. */
  const sendDropped = async (db: AbstractPowerSyncDatabase, root: string) => {
    // Builds before `dropped_writes` kept only the creates, in `queued_rows`: taken over under their uuid, without a `tx`.
    await db.execute(
      `insert into dropped_writes (id, name, args, root) select id, name, args, root from queued_rows
       where root = ? and id != ? and state = 'dropped' and args not in (select args from dropped_writes where root = ?)`,
      [root, root, root],
    )
    const rows = await db.getAll<Intent & { tx: null | number }>(
      'select id, name, args, tx from dropped_writes where root = ? order by tx',
      [root],
    )
    const old = rows.filter((row) => row.tx == null)
    const kept = [...parentsFirst(old, (row) => hooks(row).refersTo), ...rows.filter((row) => row.tx != null)]
    for (const [at, { tx, ...intent }] of kept.entries()) {
      await upload(db, intent, tx ?? undefined, kept.slice(at + 1))
      // By its root too: kept again under another dropped row, it stays for that one's Undo.
      await db.execute('delete from dropped_writes where id = ? and root = ?', [intent.id, root])
    }
  }

  /** Takes dropped row `uuid`, undone alone, out of the group of `root`, with the kept writes that need it. */
  const regroup = (db: AbstractPowerSyncDatabase, root: string, uuid: string) =>
    db.writeTransaction(async (tx) => {
      const group = new Set([uuid])
      for (const write of await tx.getAll<Intent>('select * from dropped_writes where root = ? order by tx', [root])) {
        const { creates, refersTo, removes, restores } = hooks(write)
        // Its create goes out as the Undo, which takes its delete back.
        if ([creates, removes, restores].includes(uuid)) {
          await tx.execute('delete from dropped_writes where id = ?', [write.id])
        } else if ([removes, restores, ...(refersTo ?? [])].some((ref) => ref != null && group.has(ref))) {
          if (creates != null) group.add(creates)
          await tx.execute('update dropped_writes set root = ? where id = ?', [uuid, write.id])
        }
      }
      for (const id of group) await tx.execute('update queued_rows set root = ? where id = ?', [uuid, id])
    })

  /** The last write queued behind the current one that takes a row out from under deleted `uuid`, while none that was
   *  brought back is left. */
  const lastLeaving = async (db: AbstractPowerSyncDatabase, uuid: string) => {
    for (const other of (await queuedIntents(db)).slice(1).reverse()) {
      const { leaves } = hooks(other)
      if (leaves != null && (await isEmptiedBy(db, uuid, leaves))) return other.id
    }
    return undefined
  }

  // Undone before upload: the pair cancels, and the Undo still goes out, applied as standing. Once tried, the server
  // may have applied it, so it goes again and the Undo waits for its answer.
  const cancelledUnsent = async (db: AbstractPowerSyncDatabase, intent: Intent, undone: boolean) => {
    if (undone && (await rowOf(db, intent.id)) == null) return true
    await mark(db, intent.id, 'sent', intent.id, intent)
    return false
  }

  /** Sends an edit unless an earlier edit of one of its subjects was refused, and marks them all when this one is. */
  const sendEdit = async (db: AbstractPowerSyncDatabase, subjects: string[], intent: Intent, txId?: number) => {
    for (const subject of subjects) {
      const earlier = await rowOf(db, subject)
      // An edit queued after the refusal was made with it on screen, so it goes out.
      if (earlier?.state === 'refused' && (txId == null || earlier.through == null || txId <= earlier.through)) {
        await end(db, { ...intent, cause: earlier.root, status: 'refused' })
        return false
      }
    }
    return deliver(db, intent, subjects)
  }

  // fallow-ignore-next-line complexity -- each branch is one rule of CONTEXT.md **intent**, each with its test
  const upload = async (
    db: AbstractPowerSyncDatabase,
    intent: Intent,
    txId?: number,
    behind?: Intent[],
  ): Promise<boolean> => {
    const own = hooks(intent)
    // `behind`: this one was dropped and its Undo sends it, before these. Nothing is dropped again.
    const waiting = async () => [...(behind ?? []), ...(await queuedIntents(db))]
    const refuse = async (root: string) => {
      await end(db, { ...intent, cause: root, status: 'refused' }, own.creates == null ? [] : [own.creates])
      return false
    }
    // Refused before the app closed on it (a build before this one marked only its rows, with its id as `root`).
    const ended = await db.getOptional(`select 1 from queued_rows where state = 'refused' and (id = ? or root = ?)`, [
      intent.id,
      intent.id,
    ])
    if (ended != null) {
      if (own.restores != null) await sendDropped(db, own.restores)
      return false
    }
    const keepForUndo = async (root: string) => {
      await db.execute('insert or replace into dropped_writes (id, name, args, root, tx) values (?, ?, ?, ?, ?)', [
        intent.id,
        intent.name,
        intent.args,
        root,
        txId,
      ])
      return false
    }
    // Before the edit branch: an edit of a device row goes down with that row's create.
    const needed = await Promise.all((own.refersTo ?? []).map((uuid) => rowOf(db, uuid)))
    const refusedNeed = needed.find((row) => row?.state === 'refused')
    if (refusedNeed != null) return refuse(refusedNeed.root)
    const droppedNeed = needed.find((row) => row?.state === 'dropped')
    if (droppedNeed != null) {
      if (own.creates != null) await mark(db, own.creates, 'dropped', droppedNeed.root, intent)
      return keepForUndo(droppedNeed.root)
    }
    if (own.subject != null) return sendEdit(db, [own.subject], intent, txId)
    if (own.places != null) {
      const undone = (await waiting()).some((other) => hooks(other).undoes === intent.id)
      if (await cancelledUnsent(db, intent, undone)) return false
      return sendEdit(db, own.places, intent, txId)
    }
    const names = own.removes ?? own.restores
    if (own.creates == null && names == null) return deliver(db, intent)
    const named = names == null ? undefined : await rowOf(db, names)
    if (named?.state === 'refused') return refuse(named.root)
    const later = (await waiting()).filter((other) => other.id !== intent.id).map(hooks)
    // A child of a dropped row, deleted or restored on its own; the root's own pair is the drop and its Undo.
    if (named?.state === 'dropped' && named.root !== names) {
      const { root } = named
      const turn = later.findIndex((other) => other.removes === root || other.restores === root)
      const { group, naming } = await groupOf(db, root, later.slice(0, turn))
      // Kept, a write that changes another row would go out with the root, after what was queued for that row since.
      const waits = turn >= 0 && !naming.some((other) => other.changes?.some((id) => !group.has(String(id))))
      if (own.restores == null || waits) return keepForUndo(root)
      await regroup(db, root, own.restores)
    }
    if (own.creates != null) {
      const made = await rowOf(db, own.creates)
      if (behind == null && made?.state !== 'sent' && (await droppable(db, own.creates, later))) {
        // Its own uuid as root: what it takes with it files under it.
        await mark(db, own.creates, 'dropped', own.creates, intent)
        return false
      }
      return sendCreate(db, own.creates, intent)
    }
    if (own.restores != null && (named?.state === 'dropped' || (named?.state === 'sent' && named.root === intent.id))) {
      if (behind == null && named.state === 'dropped') {
        // What an Undo of a row under this one kept counts too: moved out, that row stays.
        const kept = await db.getAll<Intent>('select * from dropped_writes where root = ?', [own.restores])
        if (await droppable(db, own.restores, [...kept.map(hooks), ...later])) return false
      }
      // Never uploaded, so the restore goes out as its create, under this write id, also when it is retried.
      const ok = await sendCreate(db, own.restores, { args: named.args, id: intent.id, name: named.name })
      await sendDropped(db, own.restores)
      return ok
    }
    if (named?.state === 'dropped') return false
    if (own.removes != null) {
      const undone = later.some((other) => other.restores === own.removes)
      if (behind == null && !undone && (await rowOf(db, intent.id)) == null) {
        // Rows undone alone move out from under this one: kept until they have, or the server deletes them with it.
        const last = await lastLeaving(db, own.removes)
        if (last != null) return keepForUndo(last)
      }
      if (await cancelledUnsent(db, intent, undone)) return false
    }
    return deliver(db, intent)
  }

  /** Uploads one queued intent, then the deletes kept until this move had taken its rows out. */
  const uploadQueued = async (db: AbstractPowerSyncDatabase, intent: Intent, txId?: number) => {
    const ok = await upload(db, intent, txId)
    if (hooks(intent).leaves == null) return ok
    const kept = await db.getAll<Intent & { tx: number }>(
      'select id, name, args, tx from dropped_writes where root = ? order by tx',
      [intent.id],
    )
    for (const { tx, ...write } of kept) {
      await upload(db, write, tx)
      // By its root too: kept again for a later move, it stays.
      await db.execute('delete from dropped_writes where id = ? and root = ?', [write.id, intent.id])
    }
    return ok
  }

  const uploadAll = async (db: AbstractPowerSyncDatabase): Promise<void> => {
    // PowerSync retries a thrown upload on its own timer; a held queue answers those retries without a send.
    if (tooOld) throw new Error('[queue] held for an app update')
    for (let tx = await db.getNextCrudTransaction(); tx != null; tx = await db.getNextCrudTransaction()) {
      // The transaction's table writes are the optimistic rows: the mutator, not the row, is what the server runs.
      const intent = tx.crud.find((op) => op.table === 'mutations')
      const { args, name } = (intent?.opData ?? {}) as { args: string; name: string }
      const ok = intent == null ? false : await uploadQueued(db, { args, id: intent.id, name }, tx.transactionId)
      await tx.complete()
      if (ok) applied?.()
    }
    // Nothing is queued, so no intent names a row any more; a drop stays a day for an Undo.
    const dayAgo = new Date(Date.now() - DAY_MS).toISOString()
    await db.execute(`delete from queued_rows where state != 'dropped' or created_at < ?`, [dayAgo])
    await db.execute('delete from dropped_writes where root not in (select id from queued_rows)')
    await db.execute('delete from removed_rows where created_at < ?', [dayAgo])
  }
  // After `app_update_required` nothing is sent until `resume()`.
  return Object.assign(uploadAll, { resume: () => void (tooOld = false) })
}

/** A new row may be dropped when the last thing queued for it deletes it, and no queued create needs it or the delete
 *  cascades. Not while a queued write naming it, or a row made under it, changes any row but this one. */
async function droppable(db: AbstractPowerSyncDatabase, uuid: string, later: Hooks[]) {
  const last = later.filter((other) => other.removes === uuid || other.restores === uuid).at(-1)
  if (last?.removes !== uuid) return false
  const { naming } = await groupOf(db, uuid, later)
  if (naming.some((other) => other.changes?.some((id) => String(id) !== uuid))) return false
  return last.cascades === true || !later.some((other) => other.creates != null && other.refersTo?.includes(uuid))
}

/** `root` with the rows made under it, dropped with it before an Undo or still queued, and those of `later` naming one. */
async function groupOf(db: AbstractPowerSyncDatabase, root: string, later: Hooks[]) {
  const under = await db.getAll<{ id: string }>(`select id from queued_rows where root = ? and state = 'dropped'`, [
    root,
  ])
  const group = new Set([root, ...under.map((row) => row.id)])
  const inGroup = (other: Hooks) => other.refersTo?.some((ref) => group.has(ref)) === true
  // Parents come first, so one pass finds every row under them.
  for (const other of later) if (other.creates != null && inGroup(other)) group.add(other.creates)
  return { group, naming: later.filter(inGroup) }
}

/** What an intent's hooks name, by its args. */
function hooksOf(entries: Record<string, QueueEntry<never>>, { args, name }: Pick<Intent, 'args' | 'name'>) {
  const entry: Partial<QueueEntry<unknown>> = entries[name] ?? {}
  const parsed: unknown = JSON.parse(args)
  const ask = <T>(hook: ((args: unknown) => T) | undefined) => hook?.(parsed)
  return {
    cascades: entry.cascades,
    changes: ask(entry.changes),
    creates: ask(entry.creates),
    leaves: ask(entry.leaves),
    places: ask(entry.places),
    refersTo: ask(entry.refersTo),
    removes: ask(entry.removes),
    restores: ask(entry.restores),
    subject: ask(entry.subject),
    undoes: ask(entry.undoes),
  }
}

/** `rows` in an order where each comes after every one of `rows` it refers to. */
function parentsFirst<T extends { id: string }>(rows: T[], refersTo: (row: T) => string[] | undefined): T[] {
  const left = [...rows]
  const sorted: T[] = []
  while (left.length > 0) {
    const next = left.findIndex((row) => !refersTo(row)?.some((uuid) => left.some((other) => other.id === uuid)))
    sorted.push(...left.splice(Math.max(next, 0), 1))
  }
  return sorted
}

const rowOf = (db: AbstractPowerSyncDatabase, uuid: string) =>
  db.getOptional<QueuedRow>('select state, root, name, args, through from queued_rows where id = ?', [uuid])

/** Queues a mutator call with its optimistic write; answers the write id it will be sent under. */
export async function enqueue<Args>(
  db: AbstractPowerSyncDatabase,
  name: string,
  entry: QueueEntry<Args>,
  args: Args,
  account: string,
): Promise<string> {
  return db.writeTransaction(async (tx) => {
    // PowerSync adds uuid() (v4) to SQLite; React Native has no `crypto`.
    const { id } = await tx.get<{ id: string }>('select uuid() as id')
    await entry.apply(tx, args, account)
    const made = entry.creates?.(args)
    // Written anew: none of a refused row's values is left.
    if (made != null) await tx.execute(`delete from refused_rows where id = ? or id like '%:' || ?`, [made, made])
    await tx.execute('insert into mutations (id, name, args, created_at) values (?, ?, ?, ?)', [
      id,
      name,
      JSON.stringify(args),
      now(),
    ])
    return id
  })
}

/** {@link queuedWrites} without the mutators named in `except`: what the sign-out prompt counts as changes. */
export async function queuedChanges(db: AbstractPowerSyncDatabase, except: readonly string[]): Promise<number> {
  const row = await db.get<{ n: number }>(
    `select count(*) as n from ps_crud where data ->> '$.type' = 'mutations'
      and data ->> '$.data.name' not in (select value from json_each(?))`,
    [JSON.stringify(except)],
  )
  return row.n
}

/** Writes not sent yet: one intent each, though a write puts its optimistic rows in the upload queue too. */
export async function queuedWrites(db: AbstractPowerSyncDatabase): Promise<number> {
  const row = await db.get<{ n: number }>(`select count(*) as n from ps_crud where data ->> '$.type' = 'mutations'`)
  return row.n
}

/** Forgets refusal `id` of a create that was sent again and refused as write `next`. What waited on it waits on that
 *  one now, or on the refusal that one is under. */
export async function replaceRefusal(db: AbstractPowerSyncDatabase, id: string, next: string): Promise<void> {
  await db.writeTransaction(async (tx) => {
    await tx.execute(
      `update write_outcomes set cause = (select coalesce(n.cause, n.id) from write_outcomes n where n.id = ?)
       where cause = ? and id <> ?`,
      [next, id, id],
    )
    await tx.execute('delete from write_outcomes where id = ?', [id])
  })
}

/** Queues again, as they were stored, the writes refused with create `id`, once that create is queued again, and
 *  clears its notice. Parents first: refusals stored in one millisecond keep no order. */
export async function requeueGroup(
  db: AbstractPowerSyncDatabase,
  id: string,
  entries: Record<string, QueueEntry<never>>,
  account: string,
): Promise<void> {
  const group = await db.getAll<Intent>(
    `select id, name, args from write_outcomes where cause = ? order by created_at`,
    [id],
  )
  const uuidOf = new Map(group.map((write) => [hooksOf(entries, write).creates, write.id]))
  const ordered = parentsFirst(group, (write) =>
    hooksOf(entries, write).refersTo?.map((uuid) => uuidOf.get(uuid) ?? uuid),
  )
  for (const { args, name } of ordered) await enqueue(db, name, entries[name], JSON.parse(args) as never, account)
  await settle(db, id)
}

/** Forgets the answer to write `id` and the writes refused with it: read by the form that waited for it, or
 *  dismissed from the notice. With `writes`, the args a form showed, any other stays and gets a notice of its own. */
export async function settle(db: AbstractPowerSyncDatabase, id: string, writes?: readonly string[]): Promise<void> {
  const shown = writes == null ? '' : ' and args in (select value from json_each(?))'
  await db.execute(`delete from write_outcomes where id = ? or cause = ?${shown}`, [
    id,
    id,
    ...(writes == null ? [] : [JSON.stringify(writes)]),
  ])
}

/** Forgets the answer a form showed, unless it refused an Undo whose row was dropped with writes of its own: they are
 *  refused with it, maybe only after this, and the notice shows them all under its reason. */
export async function settleShown<Args>(
  db: AbstractPowerSyncDatabase,
  id: string,
  entry: QueueEntry<Args>,
  args: Args,
): Promise<void> {
  const restored = entry.restores?.(args)
  if (restored == null) return settle(db, id)
  const group = await db.getOptional(
    `select 1 from write_outcomes where id = ? and status = 'refused' and (
       exists (select 1 from dropped_writes where root = ?) or exists (select 1 from write_outcomes where cause = ?))`,
    [id, restored, id],
  )
  if (group == null) await settle(db, id)
}

/** Whether an answer may still change on a later send: none, a gateway, a limit, a token, or a 500 not yet capped. */
function held(answer: Awaited<ReturnType<Sender>>, failed: number): answer is undefined {
  if (answer == null || HOLD.has(answer.status)) return true
  return answer.status >= 500 && failed < MAX_FAILURES
}

/** Stores the final answer to an intent, for the form waiting on it or the refusal notice. */
async function keep(db: Pick<Transaction, 'execute'>, kept: Ended & Intent) {
  // An applied answer no form read within a minute never will be: a form waits seconds, not minutes.
  await db.execute(
    `delete from write_outcomes where status = 'applied' and created_at < ? and id not in (select id from undo_pins)`,
    [new Date(Date.now() - 60_000).toISOString()],
  )
  await db.execute(
    `insert or replace into write_outcomes (id, name, args, status, data, message, field, conflicts, cause, created_at)
     values (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      kept.id,
      kept.name,
      kept.args,
      kept.status,
      kept.data ?? null,
      kept.message ?? null,
      kept.field ?? null,
      kept.conflicts ?? null,
      kept.cause ?? null,
      now(),
    ],
  )
}

async function mark(
  db: Pick<Transaction, 'execute'>,
  uuid: string,
  state: QueuedRow['state'],
  root: string,
  { args, name }: Intent,
) {
  await db.execute(
    `insert or replace into queued_rows (id, state, root, name, args, created_at, through)
     values (?, ?, ?, ?, ?, ?, (select max(tx_id) from ps_crud))`,
    [uuid, state, root, name, args, now()],
  )
}

/** What to keep of a final answer: the data, or the refusal in our words (a handler that kept failing has none). */
function outcomeOf(answer: NonNullable<Awaited<ReturnType<Sender>>>, failing: boolean): Outcome {
  if (answer.ok) return { data: JSON.stringify(answer.json?.data ?? null), status: 'applied' }
  if (failing) return { message: formError('error_server_title'), status: 'refused' }
  const conflicts = answer.json?.conflicts
  return {
    conflicts: conflicts == null ? null : JSON.stringify(conflicts),
    field: answer.json?.field,
    message: answer.json?.message,
    status: 'refused',
  }
}

/** A device row's serial: never a server one, so nothing can mistake it for one. */
export const deviceNid = () => -(1 + Math.floor(Math.random() * 2 ** 31))

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-/i

const deviceRef = (id: unknown): string | undefined => (typeof id === 'string' && UUID.test(id) ? id : undefined)

/** The rows made offline that args name by device id, each once, or nothing when they name only serials. */
export function deviceRefs(...ids: unknown[]): string[] | undefined {
  const refs = [...new Set(ids.map(deviceRef).filter((id) => id != null))]
  return refs.length > 0 ? refs : undefined
}

/** The row an arg names: a device uuid is its synced id, anything else (a number, a numeric string) its serial. */
export const rowWhere = (id: unknown): [where: string, value: unknown] =>
  deviceRef(id) != null ? ['id = ?', id] : ['nid = ?', Number(id)]

/** The signed-in user's synced row. */
export const callerUser = (tx: Pick<Transaction, 'get'>, account: string) =>
  tx.get<{ nid: number }>('select nid from users where auth_user_fk = ?', [account])

/** The serial of the row an arg names, for writes that join its children by serial. */
export async function nidOf(tx: Pick<Transaction, 'get'>, table: SubjectTable, id: number | string): Promise<number> {
  const [where, value] = rowWhere(id)
  return (await tx.get<{ nid: number }>(`select nid from ${table} where ${where}`, [value])).nid
}

/** The add form of a create refused for its parent, which asks where it belongs: in its parent's region while the
 *  device still holds that parent. */
export async function parentlessHref(
  db: Pick<AbstractPowerSyncDatabase, 'getOptional'>,
  path: string,
  parent: { id: unknown; table: SubjectTable },
  params: Record<string, string> = {},
): Promise<string> {
  const [where, value] = rowWhere(parent.id)
  const row = await db.getOptional<{ region_fk: number }>(`select region_fk from ${parent.table} where ${where}`, [
    value,
  ])
  const query = Object.entries({ ...params, ...(row == null ? {} : { regionFk: String(row.region_fk) }) })
    .map(([key, param]) => `${key}=${encodeURIComponent(param)}`)
    .join('&')
  return query !== '' ? `${path}?${query}` : path
}

/** An edit's optimistic write: the columns of the fields its `was` names, and the row marked `pending`. `columns` maps a field to its column and new value. */
export async function writeEdit(
  tx: Transaction,
  table: SubjectTable,
  id: number | string,
  columns: Record<string, [column: string, value: unknown]>,
  was: object,
) {
  const written = Object.entries(columns).filter(([field]) => field in was)
  const sets = [...written.map(([, [column]]) => `${column} = ?`), 'pending = 1']
  const [where, value] = rowWhere(id)
  // Not pending: the server's copy has replaced what a refusal left.
  const synced = await tx.getOptional<{ id: string; nid: number }>(
    `select id, nid from ${table} where ${where} and pending is not 1`,
    [value],
  )
  if (synced != null) {
    const names = [subjectKey(table, synced.nid), subjectKey(table, synced.id)]
    await tx.execute('delete from refused_rows where id in (?, ?)', names)
  }
  await tx.execute(`update ${table} set ${sets.join(', ')} where ${where}`, [
    ...written.map(([, [, value]]) => value),
    value,
  ])
}

/** Marks a row the device changed without a field of its own (a pin move, topo lines). */
export const markPending = (tx: Transaction, table: SubjectTable, id: number | string) =>
  writeEdit(tx, table, id, {}, {})
