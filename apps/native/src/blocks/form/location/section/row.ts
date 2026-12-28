import type { SymbolIconName } from '@grnyte/shared/theme/icons'

export interface LocationRowProps {
  /** Working: shows it and takes no press. */
  busy?: boolean
  destructive?: boolean
  icon: SymbolIconName
  label: string
  name: string
  note?: string
  onPress: () => void
}
