import { Text } from 'react-native'
import { useMapTheme } from '../../useMapTheme'

/** The base map's credit, as it stands on every map. `grows`: how far with large text, or as far as that does. */
export function CreditText({ grows }: { grows?: number }) {
  const theme = useMapTheme()
  return (
    // b3: 70 % of the halo colour, so the credit reads over any tile.
    <Text
      maxFontSizeMultiplier={grows}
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
  )
}
