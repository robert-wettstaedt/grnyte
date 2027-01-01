import type { Conflict } from '@grnyte/shared/queue/queue'
import { useQuery } from '@powersync/react'
import { useState } from 'react'
import { useReader } from '../../account/useReader'
import { useSynced } from '../../sync/read/useSynced'
import { toaster } from '../../ui/toast/toaster'
import {
  arrived,
  asked,
  lineOf,
  picked,
  refused,
  seedPast,
  shown,
  typed,
  type Choice,
  type FieldConflicts,
  type Side,
} from './choices'
import { authorOf, type Person } from './conflictWords'

interface EditForm<Values> {
  onChange: (change: Partial<Values>) => void
  /** The conflicts of a refused edit that the form opened with. They may arrive after the first render. */
  opened: readonly Choice[]
  /** What the form opened with. */
  seed: undefined | Values
  /** The row as it is on the device now. `undefined` while the server's copy is on its way. */
  stored: undefined | Values
  values: undefined | Values
}

/** An edit form's fields that someone else changed meanwhile, with the choice at each. */
export function useConflicts<Values extends Record<string, unknown>>({
  onChange,
  opened,
  seed,
  stored,
  values,
}: EditForm<Values>) {
  const [own, setHeld] = useState<readonly Choice[]>()
  const held = own ?? opened
  const known = arrived(held, stored)
  if (known.some((choice, index) => choice !== held[index])) setHeld(known)
  const { id } = useReader()
  const people = useQuery<Person>('select nid, username from users where nid in (select value from json_each(?))', [
    JSON.stringify(held.map(({ by }) => by)),
  ])
  const membersSynced = useSynced('members')
  const sent = seed && seedPast(held, seed)
  const pick = (field: string, side: Side) => {
    const { held: next, value } = picked(held, field, side)
    setHeld(next)
    onChange({ [field]: value } as Partial<Values>)
  }
  const fields = held.map((choice) => {
    const { by, field } = choice
    const who = { author: authorOf(by, people.data, membersSynced), you: by != null && by === id }
    return [field, shown(choice, values?.[field], who, (side) => pick(field, side))]
  })
  return {
    /** Takes a refused save's conflicts, and says so wherever the form is scrolled to: the line may be out of view. */
    add: (conflicts: readonly Conflict[]) => {
      if (sent == null || values == null) return
      const next = refused(held, conflicts, sent, values)
      setHeld(next)
      // Not an error: that would stay in front of the "Saved" of the next save.
      toaster.create({ title: lineOf(next) ?? '', type: 'info' })
    },
    /** What the next save names as replaced although it may read as unchanged. */
    asked: asked(held) as Partial<Values>,
    fields: Object.fromEntries(fields) as FieldConflicts<Values>,
    onChange: (change: Partial<Values>) => {
      setHeld((current) => typed(current ?? opened, change))
      onChange(change)
    },
    /** How often a side of each choice was pressed. */
    picks: Object.fromEntries(held.map(({ field, picks }) => [field, picks])) as Partial<Record<string, number>>,
    /** What the next save replaces. */
    seed: sent,
    /** The line above the form's fields. */
    subtitle: lineOf(held),
  }
}
