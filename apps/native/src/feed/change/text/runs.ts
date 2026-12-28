import type { ChangeView } from '@grnyte/shared/entities/feed/event/change/change'
import type { ProseSegment } from '@grnyte/shared/entities/feed/event/change/prose'
import { referenceRegex, referencesAsText, type MarkdownReference } from '@grnyte/shared/markdown/remark-references'
import { referenceLabels } from '../../../markdown/names/labels'
import { m } from '../../../paraglide/messages'

export interface ShownText {
  after: string | undefined
  before: string | undefined
  /** The text with its marks, or `undefined` where the old and the new one stand on their own. */
  runs: ProseSegment[] | undefined
}

export type TextChange = Extract<ChangeView, { kind: 'prose' }>

/** An unchanged part longer than this is cut. */
const LONG = 160
/** How much of it stays beside a change, in characters. */
const NEAR = 60
/** A new part with more pieces than this stays whole: each one is a view to draw. */
const PIECES = 200

/** What a screen reader says: the text as it is drawn, with a word for each mark. */
export function spokenText(field: string, { after, before, runs }: ShownText): string {
  if (runs == null)
    return m.events_changeSpoken({
      after: after || m.events_valueNotSet(),
      before: before || m.events_valueNotSet(),
      field,
    })
  const words = runs.flatMap(({ kind, value }) => {
    const tag = value.trim()
    if (kind === 'added') return m.events_changeTagAdded({ tag })
    if (kind === 'removed') return m.events_changeTagRemoved({ tag })
    return /[\p{L}\p{N}]/u.test(tag) ? tag : []
  })
  return `${field}: ${words.join(', ')}`
}

/** Named last: so no cut goes through a name, and no mark depends on whether a name has arrived. */
export function textOf(change: TextChange, references: readonly MarkdownReference[]): ShownText {
  const named = (text: string) => referencesAsText(text, references, referenceLabels)
  return {
    after: change.after && named(change.after),
    before: change.before && named(change.before),
    runs: runsOf(change)?.map(({ kind, value }) => ({ kind, value: named(value) })),
  }
}

function cut(value: string, first: boolean, last: boolean) {
  if (value.length <= LONG) return value
  const head = first ? '' : value.slice(0, NEAR).replace(/\S*$/, '')
  const tail = last ? '' : value.slice(-NEAR).replace(/^\S*/, '')
  return `${head}…${tail}`
}

/** Hardly a word stayed, and marked word by word it would be a jumble. Not so where one text is part of the other. */
function isRewritten(segments: ProseSegment[]) {
  const size = { added: 0, removed: 0, same: 0 }
  // A reference counts as one letter, or one swapped in a short sentence would outweigh the rest.
  for (const { kind, value } of segments) {
    size[kind] += value.replace(new RegExp(referenceRegex, 'gi'), 'x').replace(/\s/g, '').length
  }
  return size.same * 3 < size.same + Math.min(size.added, size.removed)
}

function runsOf({ segments }: TextChange): ProseSegment[] | undefined {
  if (segments == null || isRewritten(segments)) return undefined
  const last = segments.length - 1
  return segments.flatMap((segment, index) => {
    const { kind, value } = segment
    if (kind === 'same') return last > 0 ? { kind, value: cut(value, index === 0, index === last) } : segment
    // A line break carries no mark, or the ground of a new paragraph fills the empty line above it.
    if (kind === 'added') {
      const pieces = value.split(/(\r?\n\s*)/).filter(Boolean)
      if (pieces.length > PIECES) return segment
      return pieces.map((piece) => ({ kind: piece.trim() ? kind : ('same' as const), value: piece }))
    }
    const next = segments[index + 1]
    // The comparison gives a word and its replacement without the space between them.
    return next?.kind === 'added' && !/\s$/.test(value) && !/^\s/.test(next.value)
      ? [segment, { kind: 'same' as const, value: ' ' }]
      : segment
  })
}
