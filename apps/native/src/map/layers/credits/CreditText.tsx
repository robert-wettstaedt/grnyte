import { Text } from 'react-native'
import { MAX_TEXT_SCALE } from '../../../ui/a11y/textScale'
import { useMapTheme } from '../../useMapTheme'

/** The base map's credit, as it stands on every map. Its limit keeps it clear of sheets and inside a small map. */
export function CreditText() {
  const theme = useMapTheme()
  return (
    // b3: 70 % of the halo colour, so the credit reads over any tile.
    <Text
      maxFontSizeMultiplier={MAX_TEXT_SCALE}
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
