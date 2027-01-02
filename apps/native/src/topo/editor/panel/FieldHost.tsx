import { Host } from '@expo/ui/swift-ui'
import type { ReactElement } from 'react'
import { ROW_INSET } from '../../../forms/fields/group/useMargin'
import { useTheme } from '../../../theme/useTheme'

/** Around a form's field that stands outside of a form, without the inset of a form's row. Android's fields bring their own. */
export function FieldHost({ children }: { children: ReactElement }) {
  const { tint } = useTheme()
  return (
    <Host
      ignoreSafeArea="all"
      matchContents={{ vertical: true }}
      seedColor={tint}
      style={{ marginHorizontal: -ROW_INSET }}
    >
      {children}
    </Host>
  )
}
