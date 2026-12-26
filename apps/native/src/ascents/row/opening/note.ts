import { referenceRegex } from '@grnyte/shared/markdown/remark-references'

const PLACE = new RegExp(referenceRegex, 'i')
/**
 * Whether the whole note is drawn in a closed row too: its names would be read again and show placeholders for a moment.
 * Not with a picture, which would load before anyone opens the row.
 */
export const staysDrawn = (note: string) => PLACE.test(note) && !note.includes('![')

// Rather one too many: a link or an end that is missed could not be reached.
const LINK = /[[<@]|:\/\/|www\./i
/** Small headings and code: set smaller than their preview, so the whole can be lower than a preview that cuts it. */
const SMALL_BLOCK = /#{5}|```|~~~|^( {4}|\t)/m
/** Whether a note has to be seen whole, even if two lines seem to hold it. */
export const wantsWhole = (note: string) => [PLACE, LINK, SMALL_BLOCK].some((pattern) => pattern.test(note))
