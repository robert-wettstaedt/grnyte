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
  const { fontScale, height, radius } = useGradeSize(grows)
  return (
    // Its own height: iOS draws the text a pixel higher than its line.
    <View style={{ backgroundColor: ground, borderRadius: radius, height, paddingHorizontal: 8 * fontScale }}>
      <Text
        // Scaled here: `maxFontSizeMultiplier` leaves out the line height on Android.
        allowFontScaling={false}
        numberOfLines={1}
        style={{
          color: ink,
          fontSize: 12 * fontScale,
          fontWeight: '600',
          lineHeight: height,
        }}
      >
        {label}
      </Text>
    </View>
  )
}

/** How high the badge is and how round, for what stands beside it with the same `grows`. */
export function useGradeSize(grows = Infinity) {
  const fontScale = Math.min(useWindowDimensions().fontScale, grows)
  return { fontScale, height: 20 * fontScale, radius: 8 * fontScale }
}
