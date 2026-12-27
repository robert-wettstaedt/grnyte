import { getGradeBand, getGradeColor, GRADE_TEXT_COLORS, UNGRADED_TEXT_COLOR } from '@grnyte/shared/theme/colors'
import { Text, useWindowDimensions, View } from 'react-native'

type Props = {
  gradeId: number | undefined
  /** The most it grows with the system's text size. In a row it is capped, so the name beside it keeps its room. */
  grows?: number
  label: string
}

/** A grade on its colour, as the PWA's badge. */
export function GradePill({ gradeId, grows, label }: Props) {
  const band = getGradeBand(gradeId)
  const fontScale = Math.min(useWindowDimensions().fontScale, grows ?? Infinity)
  return (
    <View
      style={{ backgroundColor: getGradeColor(gradeId), borderRadius: 8 * fontScale, paddingHorizontal: 8 * fontScale }}
    >
      <Text
        // Scaled here: `maxFontSizeMultiplier` leaves out the line height on Android.
        allowFontScaling={false}
        numberOfLines={1}
        style={{
          color: band == null ? UNGRADED_TEXT_COLOR : GRADE_TEXT_COLORS[band - 1],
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
