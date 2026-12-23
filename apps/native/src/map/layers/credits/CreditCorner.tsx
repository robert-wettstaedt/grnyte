import en from '@grnyte/shared/messages/en'
import { Pressable, Text } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { useMapTheme } from '../../useMapTheme'

const EDGE = 8
const HEIGHT = 48
/** How far up from the safe area the credit takes taps. */
export const CREDIT_SPACE = HEIGHT + EDGE

/** The base map's credit, always on the map. Leads to everybody's credits. */
export function CreditCorner({ onPress }: { onPress: () => void }) {
  const insets = useSafeAreaInsets()
  const theme = useMapTheme()
  return (
    <Pressable
      accessibilityHint={en.map_showAttribution}
      accessibilityRole="button"
      onPress={onPress}
      style={{
        bottom: insets.bottom + EDGE,
        // The small credit sits at the bottom of a touch area as tall as Android asks for.
        justifyContent: 'flex-end',
        minHeight: HEIGHT,
        position: 'absolute',
        right: insets.right + EDGE,
      }}
      testID="osmCredit"
    >
      {/* b3: 70 % of the halo colour, so the credit reads over any tile. */}
      <Text
        style={{
          backgroundColor: `${theme.halo}b3`,
          borderRadius: 4,
          color: theme.label,
          fontSize: 11,
          paddingHorizontal: 4,
        }}
      >
        © OpenStreetMap
      </Text>
    </Pressable>
  )
}
