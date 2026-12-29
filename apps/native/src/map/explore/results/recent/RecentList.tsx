import { Platform, Pressable, StyleSheet, View } from 'react-native'
import { Icon } from '../../../../icons/Icon'
import { m } from '../../../../paraglide/messages'
import { ThemedText } from '../../../../theme/ThemedText'
import { useTheme } from '../../../../theme/useTheme'
import { MAX_TEXT_SCALE } from '../../../../ui/a11y/textScale'
import { ContentNotice } from '../../../../ui/notice/ContentNotice'

interface Props {
  onClear: () => void
  /** Puts the text into the field. */
  onPick: (text: string) => void
  onRemove: (id: string) => void
  recents: readonly { id: string; text: string }[]
}

/** The searches run on this device, newest first. Without any, what can be searched. */
export function RecentList({ onClear, onPick, onRemove, recents }: Props) {
  const { border, muted, selected, tint } = useTheme()
  if (recents.length === 0)
    // The view keeps it at the top: in a page that has room it would grow and stand in the middle.
    return (
      <View>
        <ContentNotice description={m.search_emptyHint()} icon="history" title={m.search_noRecent()} />
      </View>
    )
  return (
    <>
      <View style={styles.head}>
        <ThemedText accessibilityRole="header" maxFontSizeMultiplier={MAX_TEXT_SCALE} style={styles.title}>
          {m.search_recent()}
        </ThemedText>
        <Pressable
          accessibilityRole="button"
          android_ripple={{ borderless: true, color: selected }}
          hitSlop={13}
          onPress={onClear}
          style={({ pressed }) => pressed && Platform.OS === 'ios' && styles.pressed}
        >
          <ThemedText maxFontSizeMultiplier={MAX_TEXT_SCALE} style={{ color: tint, fontSize: 15 }}>
            {m.search_clearRecent()}
          </ThemedText>
        </Pressable>
      </View>
      {recents.map(({ id, text }, index) => (
        <View
          key={id}
          style={[styles.row, { borderColor: border }, index === recents.length - 1 && { borderBottomWidth: 0 }]}
        >
          <Pressable
            accessibilityRole="button"
            android_ripple={{ color: selected }}
            onPress={() => onPick(text)}
            style={({ pressed }) => [styles.pick, pressed && Platform.OS === 'ios' && { backgroundColor: selected }]}
          >
            <Icon color={muted} name="history" size={22} />
            <ThemedText maxFontSizeMultiplier={MAX_TEXT_SCALE} numberOfLines={1} style={styles.text}>
              {text}
            </ThemedText>
          </Pressable>
          <Pressable
            accessibilityLabel={`${m.search_removeRecent()}, ${text}`}
            accessibilityRole="button"
            android_ripple={{ borderless: true, color: selected, radius: 20 }}
            hitSlop={8}
            onPress={() => onRemove(id)}
            style={({ pressed }) => [styles.remove, pressed && Platform.OS === 'ios' && styles.pressed]}
          >
            <Icon color={muted} name="close" size={16} />
          </Pressable>
        </View>
      ))}
    </>
  )
}

const styles = StyleSheet.create({
  head: {
    alignItems: 'baseline',
    flexDirection: 'row',
    // At the largest text the button goes below the title.
    flexWrap: 'wrap',
    gap: 12,
    justifyContent: 'space-between',
    paddingBottom: 4,
    paddingHorizontal: 16,
    paddingTop: 12,
  },
  pick: {
    alignItems: 'center',
    flex: 1,
    flexDirection: 'row',
    gap: 12,
    minHeight: 48,
    paddingLeft: 16,
    paddingVertical: 10,
  },
  pressed: { opacity: 0.4 },
  remove: { alignItems: 'center', height: 48, justifyContent: 'center', width: 48 },
  row: { alignItems: 'center', borderBottomWidth: StyleSheet.hairlineWidth, flexDirection: 'row' },
  text: { flex: 1, fontSize: 17, lineHeight: 22 },
  title: { flexShrink: 1, fontSize: 17, fontWeight: '600' },
})
