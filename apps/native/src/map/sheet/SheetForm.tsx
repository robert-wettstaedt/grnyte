import { FieldGroup, Host } from '@expo/ui'
import type { ReactNode } from 'react'
import { useTheme } from '../../theme/useTheme'

/** What a sheet's page holds: `FieldGroup.Section`s with the platform's controls, which scroll. */
export function SheetForm({ children }: { children: ReactNode }) {
  const { tint } = useTheme()
  return (
    <Host seedColor={tint} style={{ flex: 1 }}>
      <FieldGroup>{children}</FieldGroup>
    </Host>
  )
}
