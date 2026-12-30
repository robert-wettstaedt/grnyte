import { Text, useWindowDimensions, View } from 'react-native'
import { useGradeColors } from './useGradeColors'

type Props = {
  gradeId: number | undefined
  /** The most it grows with the system's text size. In a row it is capped, so the name beside it keeps its room. */
  grows?: number
  label: string
}

/** A grade on its colour, as the PWA's badge. */
export function GradePill({ gradeId, grows, label }: Props) {
  const { ground, ink } = useGradeColors(gradeId)
  const fontScale = Math.min(useWindowDimensions().fontScale, grows ?? Infinity)
  return (
    <View style={{ backgroundColor: ground, borderRadius: 8 * fontScale, paddingHorizontal: 8 * fontScale }}>
      <Text
        // Scaled here: `maxFontSizeMultiplier` leaves out the line height on Android.
        allowFontScaling={false}
        numberOfLines={1}
        style={{
          color: ink,
          fontSize: 12 * fontScale,
          fontWeight: '600',
          lineHeight: 20 * fontScale,
        }}
      >
        {label}
      </Text>
    </View>
  )
}
