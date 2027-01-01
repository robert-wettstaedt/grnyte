import { ASCENT_STATUS_COLORS } from '@grnyte/shared/theme/colors'
import { ASCENT_TYPES, TYPE_ORDER, type AscentType } from '../../../ascents/types'
import type { FieldProps, Held } from '../check/fieldProps'

export type AscentTypeFieldProps = Held<AscentType | undefined> & Omit<FieldProps<AscentType | undefined>, 'label'>

const COLUMNS = 4

/** The tiles in rows: side by side, two by two in larger text, and one below the other in the largest. */
export function tileRows(fontScale: number) {
  const columns = fontScale > 1.5 ? 1 : fontScale > 1.1 ? 2 : COLUMNS
  const tiles = TYPE_ORDER.map((type) => ({
    color: ASCENT_STATUS_COLORS[type],
    icon: ASCENT_TYPES[type].icon,
    label: ASCENT_TYPES[type].label(),
    type,
  }))
  return Array.from({ length: COLUMNS / columns }, (_, row) => tiles.slice(row * columns, (row + 1) * columns))
}
