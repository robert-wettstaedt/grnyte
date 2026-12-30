import { StyleSheet, useWindowDimensions } from 'react-native'
import { Icon } from '../../icons/Icon'
import { m } from '../../paraglide/messages'
import { ThemedText } from '../../theme/ThemedText'
import { useTheme } from '../../theme/useTheme'
import { GROUP, useGroupColors } from '../../ui/group'
import { notYet } from '../../ui/notYet'
import { PressableRow } from '../../ui/press/PressableRow'

/** For an editor, in the picture's place while the route is drawn on no topo. */
export function DrawRow() {
  const { muted } = useTheme()
  const { group } = useGroupColors()
  const { scale } = useWindowDimensions()
  return (
    <PressableRow
      accessibilityLabel={m.routes_drawOnTopo()}
      accessibilityRole="button"
      // Android turns a mounted dashed border solid at a new display density.
      key={scale}
      onPress={() => notYet('draw-route')}
      style={[styles.row, { backgroundColor: group, borderColor: muted }]}
      testID="drawRoute"
    >
      <Icon color={muted} name="route" size={18} />
      <ThemedText style={styles.words}>{m.routes_drawOnTopo()}</ThemedText>
      <Icon color={muted} name="chevron-right" size={16} />
    </PressableRow>
  )
}

const styles = StyleSheet.create({
  row: {
    alignItems: 'center',
    borderRadius: 12,
    borderStyle: 'dashed',
    borderWidth: 1,
    flexDirection: 'row',
    gap: 12,
    minHeight: 48,
    paddingHorizontal: GROUP.padding,
    paddingVertical: 11,
  },
  words: { flex: 1, fontSize: 17, lineHeight: 22 },
})
