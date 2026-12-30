import { StyleSheet, Text, View } from 'react-native'
import { MAX_TEXT_SCALE } from '../ui/a11y/textScale'
import { useGradeColors } from '../ui/pill/useGradeColors'
import { gradeWords } from './gradeWords'

/** A grade as it reads, on its colour of the grade scale. Without one, a dash on grey. */
export function GradeTag({ gradeId, label }: { gradeId: null | number | undefined; label: string }) {
  const { ground, ink } = useGradeColors(gradeId)
  return (
    <View style={[styles.tag, { backgroundColor: ground }]}>
      <Text
        accessibilityLabel={gradeWords(label)}
        maxFontSizeMultiplier={MAX_TEXT_SCALE}
        numberOfLines={1}
        style={[styles.label, { color: ink }]}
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
