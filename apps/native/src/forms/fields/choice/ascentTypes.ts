import { ASCENT_STATUS_COLORS } from '@grnyte/shared/theme/colors'
import { m } from '../../../paraglide/messages'
import type { FieldProps } from '../check/fieldProps'

export type AscentType = keyof typeof ASCENT_STATUS_COLORS

export type AscentTypeFieldProps = Omit<FieldProps<AscentType | undefined>, 'label'>

const COLUMNS = 4

/** The four ways an ascent went, in the web's order and with its glyphs. */
const ascentTypes = () => [
  { icon: { filled: true, name: 'bolt' }, label: m.ascents_form_typeFlash(), type: 'flash' } as const,
  { icon: { name: 'check' }, label: m.ascents_form_typeRedpoint(), type: 'redpoint' } as const,
  { icon: { name: 'circle-dashed' }, label: m.ascents_form_typeAttempt(), type: 'attempt' } as const,
  { icon: { name: 'sync' }, label: m.ascents_form_typeRepeat(), type: 'repeat' } as const,
]

/** The tiles in rows: side by side, two by two in larger text, and one below the other in the largest. */
export function tileRows(fontScale: number) {
  const columns = fontScale > 1.5 ? 1 : fontScale > 1.1 ? 2 : COLUMNS
  const tiles = ascentTypes().map((tile) => ({ ...tile, color: ASCENT_STATUS_COLORS[tile.type] }))
  return Array.from({ length: COLUMNS / columns }, (_, row) => tiles.slice(row * columns, (row + 1) * columns))
}

/** The ground of the chosen tile: its color at 16 %, as on the web. */
export const groundOf = (color: string) => `${color}29`
