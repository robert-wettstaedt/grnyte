import { ScrollView, StyleSheet, View } from 'react-native'
import Animated from 'react-native-reanimated'
import { ActionButton } from '../../auth/ui/ActionButton'
import { ROUND_BUTTON, RoundButton } from '../../button/RoundButton'
import { m } from '../../paraglide/messages'
import { FLOATING_SHADOW } from '../../theme/shadow'
import { ThemedText } from '../../theme/ThemedText'
import { useTheme } from '../../theme/useTheme'
import { SWAP } from '../../ui/motion/useLayoutMotion'

interface Props {
  /** The path's length and walking time, once it has two points. */
  approach?: string
  /** The room it has: it scrolls where it needs more. */
  maxHeight?: number
  onAdd: () => void
  onUndo: () => void
  /** Only where the bar above has no room for it. */
  title?: string
}

/** What lies under the map a path is drawn on: what to do or how long the path is, and the button that adds a point. */
export function PathCard({ approach, maxHeight, onAdd, onUndo, title }: Props) {
  const { muted, surface } = useTheme()
  return (
    <View style={[styles.card, { backgroundColor: surface, maxHeight }]}>
      <ScrollView alwaysBounceVertical={false} contentContainerStyle={styles.content} style={styles.scroll}>
        {title != null && (
          <ThemedText accessibilityRole="header" style={styles.title}>
            {title}
          </ThemedText>
        )}
        <Animated.View {...SWAP} key={approach == null ? 'help' : 'approach'} style={styles.line}>
          {approach == null ? (
            <ThemedText style={[styles.text, { color: muted }]}>{m.parking_pathHint()}</ThemedText>
          ) : (
            <>
              <View accessible style={styles.text}>
                <ThemedText style={[styles.label, { color: muted }]}>{m.parking_approach()}</ThemedText>
                <ThemedText style={styles.value}>{approach}</ThemedText>
              </View>
              <RoundButton flat icon="undo" label={m.parking_undoPoint()} onPress={onUndo} testID="pathUndo" />
            </>
          )}
        </Animated.View>
        <ActionButton label={m.parking_addPoint()} onPress={onAdd} testID="pathAdd" />
      </ScrollView>
    </View>
  )
}

const styles = StyleSheet.create({
  card: { borderRadius: 24, boxShadow: FLOATING_SHADOW },
  // The padding is inside: the scroll view would cut the Undo button's glass at its edge.
  content: { gap: 12, padding: 16 },
  label: { fontSize: 13 },
  line: { alignItems: 'center', flexDirection: 'row', gap: 12, minHeight: ROUND_BUTTON },
  scroll: { borderRadius: 24, flexGrow: 0 },
  text: { flex: 1, fontSize: 15 },
  title: { fontSize: 17, fontWeight: '600' },
  value: { fontSize: 17, fontWeight: '600' },
})
