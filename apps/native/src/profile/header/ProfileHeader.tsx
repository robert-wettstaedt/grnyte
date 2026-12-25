import { DASH } from '@grnyte/shared/entities/guidebook/grade/label'
import { Platform, StyleSheet, useWindowDimensions, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { m } from '../../paraglide/messages'
import { useWindowSize } from '../../shell/useWindowSize'
import { ThemedText } from '../../theme/ThemedText'
import { useTheme } from '../../theme/useTheme'
import { GROUP, useGroupColors } from '../../ui/group'
import { Avatar } from '../Avatar'
import { ArrivingText } from './ArrivingText'
import { sideBySide, TILE } from './sideBySide'

/** Each is nothing while it is on its way, and a dash when it cannot be known. */
type Props = {
  contributions: string | undefined
  hardest: string | undefined
  name: string | undefined
  sends: string | undefined
}

const AVATAR = 80
const GAP = 24
const MAX_WIDTH = 640
/** How wide the longest label, "Contributions", is at the default text size. */
const LABEL = Platform.OS === 'ios' ? 83 : 80
/** Smaller than a group's, as a tile is. */
const TILE_RADIUS = Platform.OS === 'ios' ? 20 : 12

/** Who the person is and their three numbers, each on a tile. It stands on a grouped page's ground. */
// fallow-ignore-next-line complexity -- CRAP only: no component runner; drawn by its stories, its rules are sideBySide.test.ts
export function ProfileHeader({ contributions, hardest, name, sends }: Props) {
  const theme = useTheme()
  const { group } = useGroupColors()
  const { fontScale, width } = useWindowDimensions()
  const insets = useSafeAreaInsets()
  const sides = insets.left + insets.right
  const beside = useWindowSize().height === 'compact'
  const room = Math.min(width - sides, MAX_WIDTH) - 2 * GROUP.margin - (beside ? AVATAR + GAP : 0)
  const row = sideBySide(room, LABEL * fontScale)
  const figures = [
    { label: m.profile_sends(), text: sends },
    { label: m.profile_hardest(), text: hardest },
    { label: m.profile_contributions(), text: contributions },
  ]
  return (
    <View
      style={[
        styles.header,
        beside && styles.beside,
        // A bar or cutout at a side takes none of the content's width.
        {
          maxWidth: MAX_WIDTH + sides,
          paddingLeft: insets.left + GROUP.margin,
          paddingRight: insets.right + GROUP.margin,
        },
      ]}
    >
      {/* The name says who it is. */}
      <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
        <Avatar name={name} size={AVATAR} />
      </View>
      <View style={[styles.texts, beside && styles.fill]}>
        <View
          accessibilityLabel={name ?? m.common_syncing()}
          accessibilityRole="header"
          accessible
          style={!beside && styles.middle}
        >
          <ArrivingText
            ramp="title1"
            style={[styles.name, !beside && styles.centered, { color: theme.text }]}
            value={name}
            width={140}
          />
        </View>
        {/* A new element for each: iOS keeps the widths of the column when the text size changes. */}
        <View key={row ? 'row' : 'column'} style={[styles.tiles, row && styles.row]}>
          {/* fallow-ignore-next-line complexity -- CRAP only: as above */}
          {figures.map(({ label, text }) => (
            <View
              accessibilityLabel={`${label}, ${text === DASH ? m.profile_notAvailable() : (text ?? m.common_syncing())}`}
              accessible
              key={label}
              style={[styles.tile, row && styles.fill, { backgroundColor: group }]}
            >
              <ArrivingText ramp="title1" style={[styles.number, { color: theme.text }]} value={text} width={44} />
              {/* No text style of its own: it grows by the scale that LABEL is multiplied with. */}
              <ThemedText style={[styles.label, { color: theme.muted }]}>{label}</ThemedText>
            </View>
          ))}
        </View>
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  beside: { alignItems: 'flex-start', flexDirection: 'row' },
  centered: { textAlign: 'center' },
  fill: { flex: 1 },
  header: {
    alignItems: 'center',
    alignSelf: 'center',
    gap: GAP,
    paddingVertical: GROUP.margin,
    width: '100%',
  },
  label: { fontSize: 13, lineHeight: 18 },
  /** For the name's placeholder, which `textAlign` does not move. */
  middle: { alignItems: 'center' },
  name: { fontSize: 28, fontWeight: '700', lineHeight: 34 },
  number: { fontSize: 26, fontVariant: ['tabular-nums'], fontWeight: '700', lineHeight: 32 },
  row: { flexDirection: 'row' },
  texts: { alignSelf: 'stretch', gap: 24 },
  tile: { borderCurve: 'continuous', borderRadius: TILE_RADIUS, padding: TILE.padding },
  tiles: { gap: TILE.gap },
})
