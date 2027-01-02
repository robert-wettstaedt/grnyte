import { FieldGroup, Host } from '@expo/ui'
import { RNHostView } from '@expo/ui/swift-ui'
import { listRowBackground, listRowInsets } from '@expo/ui/swift-ui/modifiers'
import type { ReactElement, ReactNode } from 'react'
import { useTheme } from '../../theme/useTheme'

interface Props {
  /** A view below the rows, on the form's ground: a notice in place of a section. */
  below?: false | ReactElement
  bottom?: number
  children: ReactNode
  /** Shown while there are no rows, in their place. */
  empty?: false | ReactElement
}

/** What a sheet's page holds: `FieldGroup.Section`s with the platform's controls, which scroll. `bottom` is the room
 *  below them where the system's inset is not it: Android only, the form here pads by itself. */
export function SheetForm({ below, children, empty }: Props) {
  const { tint } = useTheme()
  const own = empty || below
  return (
    <Host seedColor={tint} style={{ flex: 1 }}>
      <FieldGroup>
        {!empty && children}
        {own && (
          // A row of the form, not a view over it: without any row the form stops drawing its ground.
          <FieldGroup.Section
            modifiers={[listRowBackground('clear'), listRowInsets({ bottom: 0, leading: 0, top: 0, trailing: 0 })]}
          >
            <RNHostView matchContents={{ vertical: true }}>{own}</RNHostView>
          </FieldGroup.Section>
        )}
      </FieldGroup>
    </Host>
  )
}
