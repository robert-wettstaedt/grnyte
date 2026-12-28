import { referenceRegex } from '#markdown/remark-references'
import { diffWords } from 'diff'

/** About 250 replaced words. The comparison's time grows with the square of the edit: seconds for two long texts. */
const MAX_PROSE_EDITS = 500

const PRIVATE_PLANE = 0xf0000

/** One run of a prose diff: text that survived the edit, text it added, text it took out. */
export interface ProseSegment {
  kind: 'added' | 'removed' | 'same'
  value: string
}

/**
 * A description edit as one text: what stayed, what went, what arrived.
 *
 * Word granularity, because that is where an edit to prose happens. `undefined` when
 * either side is empty: "Not set" against the text says more than a whole description marked
 * as one long insertion. Also when the edit is too large to compare, unless words only came or only went.
 *
 * A reference such as `!routes:501!` counts as one piece, by its target and not by its name: two
 * targets may have the same one. The apps name it when they draw the segment.
 */
export function proseDiff(before: string | undefined, after: string | undefined): ProseSegment[] | undefined {
  if (before == null || before.length === 0 || after == null || after.length === 0) {
    return undefined
  }

  const { hide, restore } = hiddenReferences()
  const [old, now] = [hide(before), hide(after)]
  const parts = diffWords(old, now, { maxEditLength: MAX_PROSE_EDITS })
  const segments: ProseSegment[] | undefined =
    parts == null
      ? onePart(old, now)
      : parts.map((part) => ({
          kind: part.added === true ? 'added' : part.removed === true ? 'removed' : 'same',
          value: part.value,
        }))
  return segments?.map(({ kind, value }) => ({ kind, value: restore(value) }))
}

/** Each target as one character of a private plane, which no comparison cuts, and back. */
function hiddenReferences() {
  const chars = new Map<string, string>()
  const tokens: string[] = []
  // A character of that plane in the text itself is hidden too, or it would come back as a target.
  const hidden = new RegExp(`${referenceRegex}|[\\u{F0000}-\\u{10FFFF}]`, 'giu')
  return {
    hide: (text: string) =>
      text.replace(hidden, (match) => {
        const token = match.toLowerCase()
        const char = chars.get(token) ?? String.fromCodePoint(PRIVATE_PLANE + tokens.length)
        if (!chars.has(token)) tokens.push(token)
        chars.set(token, char)
        return char
      }),
    restore: (text: string) =>
      text.replace(/[\u{F0000}-\u{10FFFF}]/gu, (char) => tokens[char.codePointAt(0)! - PRIVATE_PLANE]),
  }
}

/** One run of words that came or went, however long: found in one pass, where `diffWords` gives up on its size. */
function onePart(before: string, after: string): ProseSegment[] | undefined {
  const [old, now] = [before, after].map((text) =>
    text
      .trim()
      .split(/(\s+|[^\p{L}\p{N}\s])/u)
      .filter(Boolean),
  )
  const grew = now.length > old.length
  const [short, long] = grew ? [old, now] : [now, old]
  // As in `diffWords`, two gaps are alike whatever their size.
  const alike = (a: string, b: string) => a === b || (a.trim() === '' && b.trim() === '')
  let start = 0
  while (start < short.length && alike(short[start], long[start])) start++
  const rest = short.length - start
  if (!short.slice(start).every((word, index) => alike(word, long[long.length - rest + index]))) {
    return undefined
  }
  const segments: ProseSegment[] = [
    { kind: 'same', value: now.slice(0, start).join('') },
    { kind: grew ? 'added' : 'removed', value: long.slice(start, long.length - rest).join('') },
    { kind: 'same', value: now.slice(now.length - rest).join('') },
  ]
  return segments.filter(({ value }) => value !== '')
}
