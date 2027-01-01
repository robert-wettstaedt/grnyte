import { m } from '../../../../paraglide/messages'
import { fieldNote } from '../../check/fieldNote'
import type { FieldProps, Held } from '../../check/fieldProps'

export type RatingFieldProps = Held<Stars | undefined> & Omit<FieldProps<Stars | undefined>, 'hint'>
export type Stars = 1 | 2 | 3

export const STARS = [1, 2, 3] as const

/** The stars of a stored rating, where 0 is none. */
export const starsOf = ({ rating }: { rating: null | number }) => (rating || undefined) as Stars | undefined

/** Each star's name, and what a rating of that many means. */
export const starNames = (): { hint: string; name: string; stars: Stars }[] => [
  { hint: m.routes_form_rating1Hint(), name: m.routes_form_rating1(), stars: 1 },
  { hint: m.routes_form_rating2Hint(), name: m.routes_form_rating2(), stars: 2 },
  { hint: m.routes_form_rating3Hint(), name: m.routes_form_rating3(), stars: 3 },
]

/** What the last line says of a rating, such as "Classic: One of the best around." */
export function ratingHint(value: Stars | undefined) {
  const star = starNames().find(({ stars }) => stars === value)
  return star && `${star.name}: ${star.hint}`
}

/** The longest last line a rating can get. The row keeps room for it, so that no rating moves the rows below. */
export const longestNote = (optional?: boolean) =>
  starNames()
    .map(({ stars }) => {
      const field = { asked: false, empty: false, name: '', optional, value: stars }
      return fieldNote({ ...field, hint: ratingHint(stars) }).note ?? ''
    })
    .reduce((longest, note) => (note.length > longest.length ? note : longest))
