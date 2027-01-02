import type { MergePreview } from '@grnyte/shared/entities/guidebook/merge/preview'
import type { MergeKind } from '@grnyte/shared/entities/guidebook/merge/sides'
import { StyleSheet, View } from 'react-native'
import Animated from 'react-native-reanimated'
import { LoadingText } from '../../loading/LoadingText'
import { m } from '../../paraglide/messages'
import { getLocale } from '../../paraglide/runtime'
import { ThemedText } from '../../theme/ThemedText'
import { useTheme } from '../../theme/useTheme'
import { useLayoutMotion } from '../../ui/motion/useLayoutMotion'

interface Props {
  /** `undefined` while they are counted. */
  counts?: MergePreview
  kind: MergeKind
  /** Whether lines on topos can go: a route that moves to another block. Their line then has its room from the start. */
  losesLines: boolean
}

/** What moves over to the survivor, and what does not. No row moves when the counts arrive. */
// fallow-ignore-next-line complexity -- CRAP only: no component runner; checked on devices
export function CountRows({ counts, kind, losesLines }: Props) {
  const { error, muted, text } = useTheme()
  const { fadeIn } = useLayoutMotion()
  const rows = [
    { count: counts?.ascents, label: m.merges_countAscents() },
    { count: counts?.photos, label: m.merges_countPhotos() },
    ...(kind === 'routes'
      ? []
      : [
          { count: counts?.topos, label: m.merges_countTopos() },
          { count: counts?.children, label: m.merges_countChildren() },
        ]),
  ]
  const lost = counts?.topoLinesRemoved ?? 0
  return (
    <View style={{ gap: 12 }}>
      {rows.map(({ count, label }) => {
        const shown = count?.toLocaleString(getLocale())
        return (
          <View
            accessibilityLabel={`${label}: ${shown ?? m.common_syncing()}`}
            accessible
            key={label}
            style={styles.row}
          >
            <ThemedText style={[styles.text, { flexShrink: 1 }]}>{label}</ThemedText>
            <Animated.View entering={fadeIn} key={shown == null ? 'counting' : 'counted'} style={styles.count}>
              <LoadingText style={[styles.text, styles.number, { color: text }]} value={shown} width="100%" />
            </Animated.View>
          </View>
        )
      })}
      <ThemedText style={[styles.small, { color: muted }]}>{m.merges_noUndo()}</ThemedText>
      {(lost > 0 || (losesLines && counts == null)) && (
        <View>
          {/* Holds the room of the longest it can say while it is counted. */}
          <ThemedText
            accessible={false}
            importantForAccessibility="no-hide-descendants"
            style={[styles.small, { opacity: 0 }]}
          >
            {m.merges_topoLines({ count: Math.max(lost, 2) })}
          </ThemedText>
          {lost > 0 && (
            <Animated.View entering={fadeIn} style={StyleSheet.absoluteFill}>
              <ThemedText style={[styles.small, { color: error }]}>{m.merges_topoLines({ count: lost })}</ThemedText>
            </Animated.View>
          )}
        </View>
      )}
    </View>
  )
}

const styles = StyleSheet.create({
  count: { minWidth: 32 },
  number: { fontVariant: ['tabular-nums'], textAlign: 'right' },
  row: { alignItems: 'center', flexDirection: 'row', gap: 16, justifyContent: 'space-between' },
  small: { fontSize: 14, lineHeight: 20 },
  text: { fontSize: 16, lineHeight: 22 },
})
