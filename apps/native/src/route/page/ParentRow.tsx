import { Pressable, StyleSheet, View } from 'react-native'
import { Icon } from '../../icons/Icon'
import { LoadingText } from '../../loading/LoadingText'
import { m } from '../../paraglide/messages'
import { ThemedText } from '../../theme/ThemedText'
import { useTheme } from '../../theme/useTheme'
import { GROUP, groupRow, useGroupColors } from '../../ui/group'
import type { Kind } from '../../ui/kind/kind'
import { KindLine } from '../../ui/kind/KindLine'

interface Props {
  kind: Kind
  /** Nothing while it loads. */
  name: string | undefined
  onPress: () => void
  /** Named too, for a reader of several. */
  region: string | undefined
}

/** What a page's subject lies in, as a card that opens it. */
// fallow-ignore-next-line complexity -- CRAP only: no component runner; drawn by its stories
export function ParentRow({ kind, name, onPress, region }: Props) {
  const { muted, selected } = useTheme()
  const { group } = useGroupColors()
  const facts = region && m.regions_named({ name: region })
  return (
    <Pressable
      accessibilityLabel={[name, kind.word, facts].filter(Boolean).join(', ')}
      accessibilityRole="button"
      disabled={name == null}
      onPress={onPress}
      style={({ pressed }) => [groupRow(true, true), styles.row, { backgroundColor: pressed ? selected : group }]}
      testID="parent"
    >
      <View style={{ flex: 1, gap: 2 }}>
        {name == null ? (
          <LoadingText style={styles.name} value={undefined} />
        ) : (
          <ThemedText style={styles.name}>{name}</ThemedText>
        )}
        <KindLine facts={facts} fontSize={13} kind={kind} numberOfLines={0} />
      </View>
      <Icon color={muted} name="chevron-right" size={16} />
    </Pressable>
  )
}

const styles = StyleSheet.create({
  name: { fontSize: 17, lineHeight: 22 },
  row: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 12,
    minHeight: 48,
    paddingHorizontal: GROUP.padding,
    paddingVertical: 11,
  },
})
