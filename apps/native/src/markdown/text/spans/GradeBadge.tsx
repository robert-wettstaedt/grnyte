import { getGradeBand, getGradeColor, GRADE_TEXT_COLORS, UNGRADED_TEXT_COLOR } from '@grnyte/shared/theme/colors'
import { Text, useWindowDimensions, View } from 'react-native'
import type { Look } from '../look'
import { InText } from './InText'

/** A grade as the PWA's badge, a little lower, so that badges in two lines do not touch. */
export function GradeBadge({ gradeId, label, look }: { gradeId: number; label: string; look: Look }) {
  const band = getGradeBand(gradeId)
  const { fontScale } = useWindowDimensions()
  return (
    <InText look={look} words={label}>
      <View
        style={{
          backgroundColor: getGradeColor(gradeId),
          borderRadius: 8 * fontScale,
          height: 20 * fontScale,
          justifyContent: 'center',
          paddingHorizontal: 8 * fontScale,
        }}
      >
        <Text
          numberOfLines={1}
          style={{
            color: band == null ? UNGRADED_TEXT_COLOR : GRADE_TEXT_COLORS[band - 1],
            fontSize: 12,
            fontWeight: '600',
          }}
        >
          {label}
        </Text>
      </View>
    </InText>
  )
}
