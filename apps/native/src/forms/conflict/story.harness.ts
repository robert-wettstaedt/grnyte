import { useState } from 'react'
import type { Versions } from '../edit/state/taken'
import { lineOf, picked, shown, typed, type Choice, type FieldConflicts, type Side } from './choices'

/** The values of a form after a refused save, for a story: someone else changed the `fields` to `theirs`. The choices work. */
export function useStoryConflicts<Values extends Record<string, unknown>, Field extends keyof Values & string>(
  initial: Values,
  fields: Field[],
  theirs: Pick<Values, Field>,
) {
  const [values, setValues] = useState(initial)
  const [held, setHeld] = useState(() =>
    fields.map((field): Choice => ({
      again: false,
      at: new Date(Date.now() - 120_000).toISOString(),
      by: 2,
      field,
      mine: initial[field],
      picks: 0,
      theirs: theirs[field],
      was: null,
    })),
  )
  const pick = (field: string, side: Side) => {
    const next = picked(held, field, side)
    setHeld(next.held)
    setValues((current) => ({ ...current, [field]: next.value }))
  }
  const conflicts = Object.fromEntries(
    held.map((choice) => {
      const { field } = choice
      return [field, shown(choice, values[field], { author: 'Anna', you: false }, (side) => pick(field, side))]
    }),
  ) as FieldConflicts<Values>
  const onChange = (change: Partial<Values>) => {
    setHeld((current) => typed(current, change))
    setValues((current) => ({ ...current, ...change }))
  }
  const versions = Object.fromEntries(held.map(({ field, picks }) => [field, `0-${picks}`])) as Versions<Values>
  return { conflicts, onChange, subtitle: lineOf(held), values, versions }
}
