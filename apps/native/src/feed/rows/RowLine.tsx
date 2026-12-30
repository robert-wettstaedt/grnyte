import { StyleSheet, View } from 'react-native'
import { useTheme } from '../../theme/useTheme'
import { GROUP } from '../../ui/group'

/** Parts a row of a card from what stands above it. */
export function RowLine() {
  const { divider } = useTheme()
  return <View style={[styles.line, { backgroundColor: divider }]} />
}

const styles = StyleSheet.create({
  line: { height: StyleSheet.hairlineWidth, marginHorizontal: GROUP.padding },
})
