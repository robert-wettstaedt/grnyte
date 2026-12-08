import type { Conflict } from './was'

export type Conflicts = ReturnType<typeof createConflicts>

export type ConflictSide = 'mine' | 'theirs'

/** One clashing field as its form shows it (design D8): who changed it and when, and the Mine | Theirs switch. */
export interface ConflictView {
  at: null | string
  by: null | number
  /** Refused after the device came back online (a restore), else while the form was open. */
  offline: boolean
  /** The side not shown: theirs under Mine, Mine's held value under Theirs. */
  other: unknown
  pick(side: ConflictSide): void
  side: ConflictSide
  /** Theirs is the device's copy, unknown while the row is still pending. */
  theirsReady: boolean
  /** Follows an edit, Undo or Redo: a value differing from theirs is Mine, one equal to theirs shows Theirs. */
  typed(value: unknown): void
}

/** Where a field's value lives: a store field, or a component's own state. */
export interface FieldAccess {
  set(value: unknown): void
  value(): unknown
}

/** A form's clashing fields. `device` is the row's current values in the form's shape, false while pending. */
export function createConflicts(device: () => false | Record<string, unknown>) {
  // `picked`: Theirs was pressed, not reached by an Undo; only that settles a refused edit.
  let list = $state<(Conflict & { offline: boolean; picked: boolean; side: ConflictSide })[]>([])
  // Mine's value while Theirs shows; plain, since only `pick` reads it.
  // eslint-disable-next-line svelte/prefer-svelte-reactivity
  const held = new Map<number | string, unknown>()

  const add = (conflicts: readonly Conflict[], offline: boolean) => {
    const fresh = conflicts.map((conflict) => ({ ...conflict, offline, picked: false, side: 'mine' as ConflictSide }))
    list = [
      ...list.filter((kept) => !fresh.some((next) => next.field === kept.field && next.line === kept.line)),
      ...fresh,
    ]
  }

  return {
    add,
    /** The seed with each clashing field taken from the device: Mine then writes over theirs, Theirs sends nothing. */
    basis<T extends Record<string, unknown>>(seed: T): T {
      const current = device()
      if (!current) return seed
      const clashing = list.filter((conflict) => conflict.line == null && conflict.field in current)
      return { ...seed, ...Object.fromEntries(clashing.map(({ field }) => [field, current[field]])) }
    },
    get list() {
      return list
    },
    /** A refused save's catch: keeps what it names, then rethrows for the form. */
    note(cause: unknown): never {
      add((cause as { body?: { conflicts?: Conflict[] } })?.body?.conflicts ?? [], false)
      throw cause
    },
    /** A topo line's clash passes its route as `line`: the device then holds that route's line under its id. */
    view(field: string, access: FieldAccess, line?: number): ConflictView | undefined {
      const entry = list.find((conflict) => conflict.field === field && (conflict.line ?? undefined) === line)
      if (entry == null) return undefined
      const theirs = device()
      const key = line ?? field
      return {
        at: entry.at,
        by: entry.by,
        offline: entry.offline,
        other: entry.side === 'mine' ? (theirs ? theirs[key] : undefined) : held.get(key),
        pick: (side) => {
          // Pressing the side already shown (Theirs after an Undo) still counts as picking it.
          if (side === entry.side) entry.picked = side === 'theirs'
          if (side === entry.side || (side === 'theirs' && !theirs)) return
          if (side === 'theirs') {
            held.set(key, access.value())
            access.set(theirs && theirs[key])
          } else access.set(held.get(key))
          entry.side = side
          entry.picked = side === 'theirs'
        },
        side: entry.side,
        theirsReady: !!theirs,
        typed: (value) => {
          if (!theirs) return
          const same = (next: unknown) => JSON.stringify(next ?? '') === JSON.stringify(theirs[key] ?? '')
          if (entry.side === 'theirs') {
            if (!same(value)) Object.assign(entry, { picked: false, side: 'mine' })
            return
          }
          // The field's own value, not the event's: a wrapper also hears inputs nested in it.
          const current = access.value()
          if (same(current)) Object.assign(entry, { picked: false, side: 'theirs' })
          else held.set(key, current)
        },
      }
    },
  }
}

/** A clash on component state: steppers, stars and segments set it without an input event, so the view follows it. */
export function followConflict(conflicts: () => Conflicts | undefined, field: string, access: FieldAccess) {
  const view = $derived(conflicts()?.view(field, access))
  // A change after Theirs is Mine again.
  $effect(() => view?.typed(access.value()))
  return {
    get view() {
      return view
    },
  }
}
