import en from '@grnyte/shared/messages/en'

/** What a screen reader says for the filter's button: a colour alone would not tell that one is on. */
export const filterLabel = (filtered: boolean): string =>
  filtered ? `${en.common_filter}, ${en.map_filtersOn}` : en.common_filter
