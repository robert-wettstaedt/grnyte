import { StyleSheet, useWindowDimensions, View } from 'react-native'
import { LoadingText } from '../../../../loading/LoadingText'
import { Placeholder } from '../../../../loading/Placeholder'
import { rowCount } from '../../../../loading/row/rowCount'
import { useTheme } from '../../../../theme/useTheme'
import { LARGE_TEXT } from '../../../../ui/a11y/textScale'

/** One waiting search result row in the shape of a route row: its kind, name, detail and marks. */
export function ResultWaiting({ count }: { count?: number }) {
  const { border } = useTheme()
  const { fontScale, height } = useWindowDimensions()
  const large = fontScale > LARGE_TEXT
  const rowHeight = large ? 96 : 62
  return (
    <View>
      {Array.from({ length: count ?? rowCount(undefined, rowHeight, height) }, (_, index) => (
        <View key={index} style={[styles.row, { borderColor: border }]}>
          <Placeholder style={styles.kind} />
          <View style={styles.text}>
            <LoadingText style={styles.name} value={null} width="70%" />
            <LoadingText style={styles.detail} value={null} width="40%" />
            {large && <Placeholder style={styles.marks} />}
          </View>
          {!large && <Placeholder style={styles.marks} />}
        </View>
      ))}
    </View>
  )
}

const styles = StyleSheet.create({
  detail: { fontSize: 13, lineHeight: 18 },
  kind: { borderRadius: 11, height: 22, width: 22 },
  marks: { borderRadius: 6, height: 20, width: 72 },
  name: { fontSize: 17, lineHeight: 22 },
  row: {
    alignItems: 'center',
    borderBottomWidth: StyleSheet.hairlineWidth,
    flexDirection: 'row',
    gap: 12,
    minHeight: 48,
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  text: { flex: 1, gap: 2 },
})
