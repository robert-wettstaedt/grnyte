// Who holds and who waits for what. Every step is one transaction, so sessions can ask at the same moment.
import { mkdirSync } from 'node:fs'
import { homedir } from 'node:os'
import { join } from 'node:path'
import { DatabaseSync } from 'node:sqlite'

const FOLDER = join(homedir(), '.cache/grnyte-slots')
export const MINUTE = 60_000
// Measured: 1 in 20 gaps between two uses of the phone lasts longer than 10 minutes.
export const QUIET_LIMIT = 15 * MINUTE
// A waiter looks every second. One that stopped looking keeps its place but gets nothing.
const PRESENT = MINUTE / 2

export function openQueue({ limit, options, simulators }) {
  mkdirSync(FOLDER, { recursive: true })
  const db = new DatabaseSync(join(FOLDER, 'slots.db'), { timeout: MINUTE / 2 })
  // `slot` is null while the claim waits. `run` tells one session's `run` commands apart.
  db.exec(`CREATE TABLE IF NOT EXISTS claims (
    id INTEGER PRIMARY KEY AUTOINCREMENT, wants TEXT NOT NULL, slot TEXT UNIQUE,
    holder TEXT NOT NULL, label TEXT NOT NULL, run TEXT NOT NULL, since INTEGER NOT NULL, seen INTEGER NOT NULL)`)

  /** Every claim in the order of asking. */
  const claims = () => db.prepare('SELECT * FROM claims ORDER BY id').all()

  const mine = ({ holder, run }) => claims().filter((claim) => claim.holder === holder && claim.run === run)

  /** What the caller holds of `request`, more than one only for a kind. */
  const held = (caller, request) => mine(caller).filter((claim) => options.get(request).includes(claim.slot))

  const waiting = (caller, request) => mine(caller).find((claim) => claim.wants === request && !claim.slot)

  /** The caller's claim for `request`, held or else waiting. */
  const find = (caller, request) => held(caller, request)[0] ?? waiting(caller, request)

  /** The caller's claim that has, or may get, a slot that would serve `request`. */
  const rival = (caller, request) =>
    mine(caller).find(({ slot, wants }) =>
      options.get(request).some((name) => (slot ? name === slot : options.get(wants)?.includes(name))),
    )

  /** A sign of life. Returns the claim, or nothing when it is gone. */
  const renew = (id) => {
    // Not get(): it hides that the change could not be saved.
    const [claim] = db.prepare('UPDATE claims SET seen = ? WHERE id = ? RETURNING *').all(Date.now(), id)
    return claim
  }

  const drop = (id) => db.prepare('DELETE FROM claims WHERE id = ?').run(id)

  const add = ({ holder, label, run }, wants) =>
    db
      .prepare('INSERT INTO claims (wants, holder, label, run, since, seen) VALUES (?, ?, ?, ?, ?, ?)')
      .run(wants, holder, label, run, Date.now(), Date.now()).lastInsertRowid

  /** The slot for claim `id`, after each waiter before it has had its pick. */
  function turn(id) {
    const all = claims()
    const taken = new Set(all.flatMap((claim) => claim.slot ?? []))
    for (const claim of all.filter((each) => !each.slot && each.seen >= Date.now() - PRESENT)) {
      const full = [...taken].filter((slot) => simulators.has(slot)).length >= limit
      const slot = options.get(claim.wants)?.find((name) => !taken.has(name) && !(full && simulators.has(name)))
      if (claim.id === id) return slot
      if (slot) taken.add(slot)
    }
  }

  /**
   * Takes a place in the queue or keeps it, and the slot if it is this claim's turn. Asking `again` gives nothing back
   * once the claim is gone.
   */
  function ask(caller, wants, again = false) {
    const known = find(caller, wants)
    if (again && !known) return
    const id = known?.id ?? add(caller, wants)
    renew(id)
    db.prepare('DELETE FROM claims WHERE seen < ?').run(Date.now() - QUIET_LIMIT)
    if (known?.slot) {
      // Another take of this session got it meanwhile.
      const left = waiting(caller, wants)
      if (left) drop(left.id)
      return known
    }
    const slot = turn(id)
    if (!slot) return { id }
    return db.prepare('UPDATE claims SET slot = ?, since = ? WHERE id = ? RETURNING *').get(slot, Date.now(), id)
  }

  function atomically(step) {
    db.exec('BEGIN IMMEDIATE')
    try {
      const result = step()
      db.exec('COMMIT')
      return result
    } catch (error) {
      db.exec('ROLLBACK')
      throw error
    }
  }

  return { ask: (...args) => atomically(() => ask(...args)), claims, drop, find, held, renew, rival }
}
