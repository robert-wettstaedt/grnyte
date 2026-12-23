import { Text, useWindowDimensions, View } from 'react-native'
import { badgeColors } from '../../colors'
import type { Look } from '../look'
import { InText } from './InText'

/** A grade as the PWA's badge, a little lower, so that badges in two lines do not touch. */
export function GradeBadge({ gradeId, label, look }: { gradeId: number; label: string; look: Look }) {
  const { backgroundColor, color } = badgeColors(gradeId)
  const { fontScale } = useWindowDimensions()
  return (
    <InText look={look} words={label}>
      <View
        style={{
          backgroundColor,
          borderRadius: 8 * fontScale,
          height: 20 * fontScale,
          justifyContent: 'center',
          paddingHorizontal: 8 * fontScale,
        }}
      >
        <Text numberOfLines={1} style={{ color, fontSize: 12, fontWeight: '600' }}>
          {label}
        </Text>
      </View>
    </InText>
  )
}
