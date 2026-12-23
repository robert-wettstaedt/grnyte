import { m } from '../../../paraglide/messages'

/** What a screen reader says for the filter's button: a colour alone would not tell that one is on. */
export const filterLabel = (filtered: boolean): string =>
  filtered ? `${m.common_filter()}, ${m.map_filtersOn()}` : m.common_filter()
