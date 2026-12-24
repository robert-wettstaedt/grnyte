import { FieldGroup, Host } from '@expo/ui'
import type { ReactNode } from 'react'
import { useTheme } from '../../theme/useTheme'

/** What a sheet's page holds: `FieldGroup.Section`s with the platform's controls, which scroll. `bottom` is the room
 *  below them where the system's inset is not it: Android only, the form here pads by itself. */
export function SheetForm({ children }: { bottom?: number; children: ReactNode }) {
  const { tint } = useTheme()
  return (
    <Host seedColor={tint} style={{ flex: 1 }}>
      <FieldGroup>{children}</FieldGroup>
    </Host>
  )
}
