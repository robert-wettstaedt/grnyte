import { conflictBasis, isTheirs, joinConflicts } from '@grnyte/shared/forms/conflicts'
import { ms } from '@grnyte/shared/powersync/rows'
import type { Conflict } from '@grnyte/shared/queue/queue'
import { m } from '../../paraglide/messages'
import type { ConflictFieldProps } from './ConflictField'

/** One field that someone else changed meanwhile, and both its versions. */
export interface Choice extends Conflict {
  /** The latest save was refused for this field, and one before it too, and for no new field. */
  again: boolean
  mine: unknown
  /** Found while the edit waited on the device, not while the form was open. */
  offline?: boolean
  /** How often a side was pressed. */
  picks: number
  /** The version the person is shown, kept as it first arrived: a save names it as the one it replaces. */
  theirs?: unknown
  /** What the refused save named as replaced. */
  was: unknown
}

/** The fields with a choice, by name. */
export type FieldConflicts<Values> = { [Field in keyof Values]?: FieldConflict<Values[Field]> }

export type Side = 'mine' | 'theirs'

/** What a field and the `ConflictField` below it show. `version` and `other` go to the field. */
interface FieldConflict<Value> {
  choice: Omit<ConflictFieldProps, 'label'>
  /** The version that is not shown. Missing until it is on the device. */
  other?: Value
  version: string
}

type Values = Record<string, unknown>

/** After a refused save, which named `seed` as what it replaces. */
export const refused = (
  held: readonly Choice[],
  fresh: readonly Conflict[],
  seed: Values,
  values: Values,
): Choice[] => {
  const again = fresh.every(({ field }) => held.some((choice) => choice.field === field))
  return joinConflicts(
    held.map((choice) => ({ ...choice, again: false })),
    fresh.map((conflict) => {
      const before = held.find(({ field }) => field === conflict.field)
      return {
        ...conflict,
        again,
        mine: values[conflict.field],
        picks: before?.picks ?? 0,
        was: seed[conflict.field],
      }
    }),
  )
}

/** The line above the form's fields. A second refusal reads differently, or the save would seem to do nothing. */
export function lineOf(held: readonly Choice[]) {
  const again = held.filter((choice) => choice.again).length
  if (again > 0) return m.queued_conflictAgainEditing({ count: again })
  const count = held.length
  if (count === 0) return undefined
  return held.some(({ offline }) => offline)
    ? m.queued_conflictCountOffline({ count })
    : m.queued_conflictCountEditing({ count })
}

/** Takes the other versions from the row on the device. The row from before the save can still stand there for a moment.
 *  A field that is `undefined` is not known yet. */
export const arrived = (held: readonly Choice[], stored: undefined | Values): Choice[] =>
  held.map((choice) =>
    'theirs' in choice || stored?.[choice.field] === undefined || isTheirs(stored[choice.field], choice.was)
      ? choice
      : { ...choice, theirs: stored[choice.field] },
  )

/** Which version a field shows. It follows from the text, so typing changes it too. */
export const sideOf = (choice: Choice, value: unknown): Side =>
  'theirs' in choice && isTheirs(value, choice.theirs) ? 'theirs' : 'mine'

/** What a field that holds `value` and its control show of a choice. */
export function shown(
  choice: Choice,
  value: unknown,
  who: Pick<ConflictFieldProps, 'author' | 'you'>,
  pick: (side: Side) => void,
): FieldConflict<unknown> {
  const side = sideOf(choice, value)
  return {
    choice: {
      ...who,
      at: ms(choice.at),
      name: choice.field,
      // Android reports a press on the side that is shown already, too.
      onPick: (next) => {
        if (next !== side) pick(next)
      },
      ready: 'theirs' in choice,
      side,
    },
    other: side === 'mine' ? choice.theirs : choice.mine,
    version: String(choice.picks),
  }
}

export const typed = (held: readonly Choice[], change: Values): Choice[] =>
  held.map((choice) =>
    choice.field in change && sideOf(choice, change[choice.field]) === 'mine'
      ? { ...choice, mine: change[choice.field] }
      : choice,
  )

/** After a press on `side`, with the field's new value. */
export function picked(held: readonly Choice[], field: string, side: Side) {
  const choice = held.find((one) => one.field === field)
  return {
    held: held.map((one) => (one === choice ? { ...one, picks: one.picks + 1 } : one)),
    value: choice?.[side],
  }
}

/** What the next save replaces: for each choice the version the person was shown, or what the refused save named. */
export const seedPast = <Seed extends Values>(held: readonly Choice[], seed: Seed): Seed =>
  conflictBasis(
    seed,
    Object.fromEntries(held.map((choice) => [choice.field, 'theirs' in choice ? choice.theirs : choice.was])),
    held,
  )

/**
 * The fields whose other version is not on the device yet, with what their refused save replaced. A save names them even
 * when they read as before: the server holds another text, and only it can refuse them again.
 */
export const asked = (held: readonly Choice[]): Values =>
  Object.fromEntries(held.flatMap((choice) => ('theirs' in choice ? [] : [[choice.field, choice.was]])))
