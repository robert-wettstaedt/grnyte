import { HStack, RNHostView } from '@expo/ui/swift-ui'
import { listRowInsets } from '@expo/ui/swift-ui/modifiers'
import type { ReactNode } from 'react'
import { View } from 'react-native'

export interface LocationPictureProps {
  children: ReactNode
  /** What a screen reader says of the map. */
  label: string
}

/** The still map as a row of the form, from edge to edge. */
export const LocationPicture = ({ children, label }: LocationPictureProps) => (
  <HStack modifiers={[listRowInsets({ bottom: 0, leading: 0, top: 0, trailing: 0 })]}>
    <RNHostView matchContents={{ vertical: true }}>
      <View style={{ flexDirection: 'row' }}>
        {/* Starts narrow and grows, as in `FormBody`: the row never gets narrower than its content starts. */}
        <View accessibilityLabel={label} accessibilityRole="image" accessible style={{ flexGrow: 1, width: 200 }}>
          {children}
        </View>
      </View>
    </RNHostView>
  </HStack>
)
