import type { PairFormat } from '@grnyte/shared/entities/feed/event/card/verbs'
import type { ChangeView, SourceSide, TopoLineChip } from '@grnyte/shared/entities/feed/event/change/change'
import { readStoredName } from '@grnyte/shared/entities/feed/event/change/storedName'
import { formatCelsius, formatHumidity, formatMetres } from '@grnyte/shared/i18n/units'
import { ASCENT_TYPES, type AscentType } from '../../ascents/types'
import { dayDate } from '../../i18n/ago'
import { messageByKey } from '../../i18n/byKey'
import { m } from '../../paraglide/messages'
import { getLocale } from '../../paraglide/runtime'
import { ratingWords } from '../../route/ratingWords'
import { displayName } from '../../sync/refusal'
import { roleLabel } from './role'
import type { TextChange } from './text/runs'
import type { LineLabel } from './topo/LineLabels'

export interface ChangeReader {
  /** A grade as it reads in the reader's scale, once the grades have arrived. */
  gradeOf: (id: number) => string | undefined
  /** The reader's units, for a temperature or a distance. */
  imperial: boolean
  now: number
}

/** What a side of a change shows. `text` is what a screen reader says of it. */
export type Part = (
  | { gradeId: number; kind: 'grade' }
  | { kind: 'labels'; labels: readonly LineLabel[] }
  | { kind: 'link'; url: string }
  | { kind: 'stars'; rating: number }
  | { kind: 'text' }
  | { kind: 'type'; type: AscentType }
  | { kind: 'unset' }
) & { text: string }

/** A change whose sides fit beside the label. */
export type ShortChange = Exclude<ChangeView, TextChange>

export interface Values {
  /** None for a grade that has not arrived. */
  after?: Part
  /** The same, and for a change that has no two sides, such as a removed photo. Never without `after`. */
  before?: Part
}

export const labelOf = ({ field, labelParams }: ChangeView) => messageByKey(field.labelKey, labelParams)

export function spokenChange(field: string, { after, before }: Values): string {
  if (!after) return field
  return before ? m.events_changeSpoken({ after: after.text, before: before.text, field }) : `${field}: ${after.text}`
}

/** What a change was and is, in the reader's language, units and scale. */
export function valuesOf(change: ShortChange, reader: ChangeReader): Values {
  switch (change.kind) {
    case 'ascentType':
      return { after: ascentType(change.after), before: ascentType(change.before) }
    case 'chips':
      return { after: list(change.after), before: list(change.before) }
    case 'file':
      return { after: text(m.events_changeFileRemoved({ media: change.media })) }
    case 'grade': {
      const after = grade(change.afterFk, reader)
      // The old one alone would look like the new one.
      return { after, before: after && grade(change.beforeFk, reader) }
    }
    case 'location':
      return {
        after: list([
          messageByKey(change.captionKey, {
            distance: change.metres == null ? '' : formatMetres(change.metres, getLocale(), reader.imperial),
          }),
          ...(change.approximate ? [m.events_changeLocationApproximate()] : []),
        ]),
      }
    case 'pair': {
      const side = (value: string | undefined) => text(value && FORMATS[change.format](value, reader))
      return { after: side(change.after), before: change.single ? undefined : side(change.before) }
    }
    case 'rating':
      return { after: stars(change.after), before: stars(change.before) }
    case 'source':
      return { after: source(change.after), before: source(change.before) }
    case 'tags':
      return {
        after: list([
          ...change.added.map((tag) => m.events_changeTagAdded({ tag })),
          ...change.removed.map((tag) => m.events_changeTagRemoved({ tag })),
        ]),
      }
    case 'topo': {
      const labels: LineLabel[] = [
        ...(change.captionKey ? [{ text: messageByKey(change.captionKey, { media: 'photo' }) }] : []),
        ...change.added.map((line) => ({ look: 'added', text: m.events_changeTopoLineAdded(routeOf(line)) }) as const),
        ...change.redrawn.map(
          (line) => ({ look: 'redrawn', text: m.events_changeTopoLineRedrawn(routeOf(line)) }) as const,
        ),
        ...change.removed.map(
          (line) => ({ look: 'removed', text: m.events_changeTopoLineRemoved(routeOf(line)) }) as const,
        ),
      ]
      const said = list(labels.map((label) => label.text))
      return { after: labels.some(({ look }) => look) ? { kind: 'labels', labels, text: said.text } : said }
    }
  }
}

/** A value that no longer fits its format shows as it is stored. */
const FORMATS: Record<PairFormat, (value: string, reader: ChangeReader) => string | undefined> = {
  date: (value, { now }) => {
    const day = Date.parse(`${value}T00:00:00Z`)
    return Number.isNaN(day) ? value : dayDate(day, now)
  },
  humidity: (value) => (Number.isFinite(Number(value)) ? formatHumidity(Number(value), getLocale()) : value),
  name: (value) => readStoredName(value, (order) => displayName('', order)),
  role: (value) => roleLabel(value) ?? value,
  temperature: (value, { imperial }) =>
    Number.isFinite(Number(value)) ? formatCelsius(Number(value), getLocale(), imperial) : value,
  text: (value) => value,
}

const text = (value: string | undefined): Part =>
  value ? { kind: 'text', text: value } : { kind: 'unset', text: m.events_valueNotSet() }

const list = (values: string[]) => text(values.join(', '))

const routeOf = ({ name }: TopoLineChip) => ({ route: displayName(name) })

const ascentType = (value: string | undefined): Part =>
  value != null && Object.hasOwn(ASCENT_TYPES, value)
    ? { kind: 'type', text: ASCENT_TYPES[value as AscentType].label(), type: value as AscentType }
    : text(value)

function grade(id: number | undefined, { gradeOf }: ChangeReader): Part | undefined {
  if (id == null) return text(undefined)
  const label = gradeOf(id)
  return label == null ? undefined : { gradeId: id, kind: 'grade', text: label }
}

const stars = (rating: number): Part => ({ kind: 'stars', rating, text: ratingWords(rating) })

const source = ({ host, value }: SourceSide): Part =>
  host != null && value != null ? { kind: 'link', text: host, url: new URL(value).href } : text(value)
