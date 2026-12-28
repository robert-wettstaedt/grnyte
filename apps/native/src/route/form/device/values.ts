import { routeEditWas } from '@grnyte/shared/entities/guidebook/route/was'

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

/** What the form replaces: the fields it changed, with the values it opened with. */
export const replaced = (seed: RouteValues, values: RouteValues): Partial<RouteValues> =>
  only(seed, routeEditWas(texts(seed), texts(values)))
