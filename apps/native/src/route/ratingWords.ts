import { m } from '../paraglide/messages'

/** A rating as a screen reader says it. */
export const ratingWords = (rating: number) => (rating > 0 ? m.search_rating({ count: rating }) : m.search_unrated())
