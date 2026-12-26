import { normalizeEmoji } from '@grnyte/shared/entities/feed/reaction/schema'
import type { Locale } from '../../../paraglide/runtime'

export interface Emoji {
  emoji: string
  /** Its place in `GROUPS`. */
  group: number
  name: string
  words: string[]
}

export interface EmojiRow {
  cells: Emoji[]
  /** The group whose title stands above it. */
  opens: number | undefined
}

interface Listed {
  annotation: string
  emoji: string
  group: number
  tags: string[]
  version: number
}

// The web picker's data. Read once somebody opens the sheet: each is half a megabyte.
const DATA: Record<Locale, () => Promise<{ default: Listed[] }>> = {
  de: () => import('emoji-picker-element-data/de/cldr/data.json'),
  en: () => import('emoji-picker-element-data/en/cldr/data.json'),
}

/** Skin tones and hair, which are only parts of other emoji. */
const PARTS = 2

const wordsOf = (text: string) => text.toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? []

/** Every emoji up to a version of Unicode's emoji list. A newer one would show as an empty box. */
export async function loadEmoji(locale: Locale, newest: number): Promise<Emoji[]> {
  const { default: listed } = await DATA[locale]()
  return listed
    .filter(({ group, version }) => group !== PARTS && version <= newest)
    .map(({ annotation, emoji, group, tags }) => ({
      emoji: normalizeEmoji(emoji),
      group,
      name: annotation,
      words: wordsOf([annotation, ...tags].join(' ')),
    }))
}

/** Rows of `columns` for a list. A group starts a row of its own. No rows before the list has a width. */
export function rowsOf(all: Emoji[], columns: number): EmojiRow[] {
  const rows: EmojiRow[] = []
  if (columns < 1) return rows
  let group: number | undefined
  for (const emoji of all) {
    const row = rows.at(-1)
    if (row != null && emoji.group === group && row.cells.length < columns) row.cells.push(emoji)
    else rows.push({ cells: [emoji], opens: emoji.group === group ? undefined : emoji.group })
    group = emoji.group
  }
  return rows
}

/** Those with a word that starts with each word of `term`, or the emoji that `term` is. */
export function searchEmoji(all: Emoji[], term: string): Emoji[] {
  const sought = wordsOf(term)
  // The keyboard gives a hand the skin tone the reader chose, and the grid has none.
  const sign = normalizeEmoji(term.trim().replace(/\p{Emoji_Modifier}/gu, ''))
  const itself = all.filter(({ emoji }) => emoji === sign)
  if (itself.length > 0 || (sought.length === 0 && sign !== '')) return itself
  return all.filter(({ words }) => sought.every((start) => words.some((word) => word.startsWith(start))))
}
