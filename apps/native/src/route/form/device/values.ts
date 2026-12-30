import { climberKey } from '@grnyte/shared/entities/guidebook/route/climbers'
import { routeEditWas } from '@grnyte/shared/entities/guidebook/route/was'
import type { Lists } from '@grnyte/shared/forms/takeOver'
import type { RefusedWrite } from '@grnyte/shared/forms/was'
import { queuedNumber } from '../../../forms/fields/number/numberText'

/** What the form edits, `null` for nothing: JSON drops `undefined` from what a save replaces. A type, as `useConflicts` needs. */
export type RouteValues = {
  description: string
  firstAscensionists: { name: string; userFk: null | number }[]
  firstAscentYear: null | number
  gradeFk: null | number
  name: string
  /** 0, as older routes have it, is none too. */
  rating: null | number
  tags: string[]
}

/** The values that are merged entry by entry, never chosen. */
export const LISTS: Lists<RouteValues> = { firstAscensionists: climberKey, tags: String }

const text = (value: null | number) => (value == null ? '' : String(value))

/** The values as the save's schema takes them: the web's form holds texts. */
export const texts = (values: RouteValues) => ({
  ...values,
  firstAscensionists: values.firstAscensionists.map(({ name, userFk }) => ({ name, userFk: text(userFk) })),
  firstAscentYear: text(values.firstAscentYear),
  gradeFk: text(values.gradeFk),
  rating: text(values.rating),
})

/** Of `values` the fields that `was` names. */
export const only = <Values extends object>(values: Values, was: object) =>
  Object.fromEntries(Object.entries(values).filter(([field]) => field in was)) as Partial<Values>

type Texts = Partial<ReturnType<typeof texts>>

const valuesOf = ({ firstAscensionists = [], firstAscentYear, gradeFk, rating, ...same }: Texts) => ({
  ...same,
  firstAscensionists: firstAscensionists.map(({ name, userFk }) => ({ name, userFk: queuedNumber(userFk) })),
  firstAscentYear: queuedNumber(firstAscentYear),
  gradeFk: queuedNumber(gradeFk),
  rating: queuedNumber(rating),
})

/** A queued edit, which holds texts and only the fields that `was` names, as the form holds it. */
export const writeOf = ({ was, ...args }: Texts & { was: Texts }): RefusedWrite => ({
  ...valuesOf(args),
  was: only(valuesOf(was), was),
})

/** What the form replaces: the fields it changed, with the values it opened with. */
export const replaced = (seed: RouteValues, values: RouteValues): Partial<RouteValues> =>
  only(seed, routeEditWas(texts(seed), texts(values)))
