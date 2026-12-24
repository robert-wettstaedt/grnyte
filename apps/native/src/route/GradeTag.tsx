import { getGradeBand, getGradeColor, GRADE_TEXT_COLORS, UNGRADED_TEXT_COLOR } from '@grnyte/shared/theme/colors'
import { StyleSheet, Text, View } from 'react-native'

/** A grade as it reads, on its colour of the grade scale. */
export function GradeTag({ gradeId, label }: { gradeId: number; label: string }) {
  const band = getGradeBand(gradeId)
  return (
    <View style={[styles.tag, { backgroundColor: getGradeColor(gradeId) }]}>
      <Text
        numberOfLines={1}
        style={[styles.label, { color: band == null ? UNGRADED_TEXT_COLOR : GRADE_TEXT_COLORS[band - 1] }]}
      >
        {label}
      </Text>
    </View>
  )
}

const styles = StyleSheet.create({
  label: { fontSize: 12, fontWeight: '600', lineHeight: 20 },
  tag: { borderRadius: 8, paddingHorizontal: 8 },
})
