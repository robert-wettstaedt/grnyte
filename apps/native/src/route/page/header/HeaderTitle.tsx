import { Platform, StyleSheet, useWindowDimensions, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { ThemedText } from '../../../theme/ThemedText'
import { kindOf } from '../../../ui/kind/kind'
import { KindLine } from '../../../ui/kind/KindLine'

/** Beside the title on each side: the back button, and as much for the grade, with their margins. */
const BESIDE = 88
/** The bar keeps its height at every text size. */
const GROWS = 1.2

/** A route's name with what it is below, for the system's header, whose own title has one line only. */
export function HeaderTitle({
  name,
  room = 0,
}: {
  name: string
  /** What stands beside it takes this. */ room?: number
}) {
  const { width } = useWindowDimensions()
  const { left, right } = useSafeAreaInsets()
  const kind = kindOf('route')
  return (
    <View
      accessibilityLabel={`${name}, ${kind.word}`}
      accessibilityRole="header"
      accessible
      // iOS lets a wide title run under its buttons, Android up to what stands at the end.
      style={Platform.select({
        android: { paddingRight: 12 },
        default: { alignItems: 'center', maxWidth: width - left - right - 2 * BESIDE - room },
      })}
    >
      <ThemedText maxFontSizeMultiplier={GROWS} numberOfLines={1} style={styles.name}>
        {name}
      </ThemedText>
      <KindLine fontSize={12} grows={GROWS} kind={kind} />
    </View>
  )
}

const styles = StyleSheet.create({
  // As the system's own title.
  name: Platform.select({
    android: { fontFamily: 'sans-serif-medium', fontSize: 20 },
    default: { fontSize: 17, fontWeight: '600' },
  }),
})
