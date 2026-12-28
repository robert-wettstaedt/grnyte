import type { IconName } from '@grnyte/shared/theme/icons'
import { Pressable, StyleSheet, View } from 'react-native'
import { Icon } from '../../icons/Icon'
import { LoadingText } from '../../loading/LoadingText'
import { TINT_WASH } from '../../theme/roles'
import { ThemedText } from '../../theme/ThemedText'
import { useTheme } from '../../theme/useTheme'
import { GROUP, groupRow, PICTURE_GAP, SEPARATOR, useGroupColors } from '../group'

interface Props {
  /** What it is, and where: "Route in Moss Wall". */
  detail: string
  /** What else there is to say, after it. */
  facts?: string
  /** Its place in its card. Left out, it is the only row. */
  first?: boolean
  /** What it is, as a picture (`kindOf`). */
  icon: IconName
  last?: boolean
  /** Nothing while it loads. */
  name: string | undefined
  onPress: () => void
  testID: string
}

const TILE = 36

/** An area, a block or a route as a row of a card that opens it: its icon on a tile, its name and what it is. */
// fallow-ignore-next-line complexity -- CRAP only: no component runner; drawn by its stories
export function LinkRow({ detail, facts, first = true, icon, last = true, name, onPress, testID }: Props) {
  const { border, muted, selected, tint } = useTheme()
  const { group } = useGroupColors()
  return (
    <Pressable
      accessibilityLabel={[name, detail, facts].filter(Boolean).join(', ')}
      accessibilityRole="button"
      disabled={name == null}
      onPress={onPress}
      style={({ pressed }) => [groupRow(first, last), styles.row, { backgroundColor: pressed ? selected : group }]}
      testID={testID}
    >
      <View style={styles.tile}>
        <View style={[StyleSheet.absoluteFill, { backgroundColor: tint, opacity: TINT_WASH }]} />
        <Icon color={tint} name={icon} size={18} />
      </View>
      <View style={{ flex: 1, gap: 2 }}>
        {name == null ? (
          <LoadingText style={styles.name} value={undefined} />
        ) : (
          <ThemedText style={styles.name}>{name}</ThemedText>
        )}
        <ThemedText style={{ color: muted, fontSize: 13, lineHeight: 18 }}>
          {facts ? `${detail} · ${facts}` : detail}
        </ThemedText>
      </View>
      <Icon color={muted} name="chevron-right" size={16} />
      {SEPARATOR && !last && <View style={[SEPARATOR, styles.separator, { backgroundColor: border }]} />}
    </Pressable>
  )
}

const styles = StyleSheet.create({
  name: { fontSize: 17, lineHeight: 22 },
  row: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: PICTURE_GAP,
    minHeight: 48,
    paddingHorizontal: GROUP.padding,
    paddingVertical: 11,
  },
  separator: { left: GROUP.padding + TILE + PICTURE_GAP },
  tile: {
    alignItems: 'center',
    borderRadius: 10,
    height: TILE,
    justifyContent: 'center',
    overflow: 'hidden',
    width: TILE,
  },
})
