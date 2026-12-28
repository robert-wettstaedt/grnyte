import { allTags } from '@grnyte/shared/entities/membership/region/tags'

/** The chosen tags after a tap on `tag`, sorted as the page lists them. */
export const toggled = (chosen: readonly string[], tag: string) =>
  allTags([chosen.includes(tag) ? chosen.filter((other) => other !== tag) : [...chosen, tag]])
