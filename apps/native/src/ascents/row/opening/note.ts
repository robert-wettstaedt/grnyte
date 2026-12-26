import { referenceRegex } from '@grnyte/shared/markdown/remark-references'

const PLACE = new RegExp(referenceRegex, 'i')
/** Whether a note names areas, blocks, routes or users, which are read from the device each time it is drawn anew. */
export const namesPlaces = (note: string) => PLACE.test(note)

// Rather one too many: a link or an end that is missed could not be reached.
const LINK = /[[<@]|:\/\/|www\./i
/** Small headings and code: set smaller than their preview, so the whole can be lower than a preview that cuts it. */
const SMALL_BLOCK = /#{5}|```|~~~|^( {4}|\t)/m
/** Whether a note has to be seen whole, even if two lines seem to hold it. */
export const wantsWhole = (note: string) => [PLACE, LINK, SMALL_BLOCK].some((pattern) => pattern.test(note))
