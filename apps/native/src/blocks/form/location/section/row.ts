import type { SymbolIconName } from '@grnyte/shared/theme/icons'

export interface LocationRowProps {
  /** Working: shows it and takes no press. */
  busy?: boolean
  destructive?: boolean
  /** What stands in `note` is wrong with the location. */
  failed?: boolean
  /** The name of the location's field, on the row that says what is wrong with it: the form scrolls there. */
  field?: string
  icon: SymbolIconName
  label: string
  name: string
  note?: string
  onPress: () => void
}
