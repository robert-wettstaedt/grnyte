import type { IconName } from '@grnyte/shared/theme/icons'
import type { ReactNode } from 'react'
import { Pressable, StyleSheet, useWindowDimensions, View } from 'react-native'
import { Icon } from '../../icons/Icon'
import { LoadingText } from '../../loading/LoadingText'
import { ThemedText } from '../../theme/ThemedText'
import { useTheme } from '../../theme/useTheme'
import type { RowTopo } from '../../topo/data/topoQuery'
import { LARGE_TEXT, MAX_TEXT_SCALE } from '../a11y/textScale'
import { GROUP, groupRow, PICTURE_GAP, SEPARATOR } from '../group'
import { useRowGround } from './rowGround'
import { RowPicture } from './RowPicture'

interface Props {
  /** The card draws the ground, not the row. */
  bare?: boolean
  /** What it is, and where: "Route in Moss Wall". Left out, the page above says it. `null` while it loads. */
  detail?: null | string
  /** What stands before the arrow, in large text below the words. */
  end?: ReactNode
  /** What else there is to say, after it. */
  facts?: string
  /** Its place in its card. Left out, it is the only row. */
  first?: boolean
  /** What it is, as a picture (`kindOf`), where there is no photo. */
  icon: IconName
  last?: boolean
  /** Nothing while it loads. */
  name: string | undefined
  onPress: () => void
  /** Nobody knows yet whether there is a photo. */
  photoComing?: boolean
  /** What only a screen reader says, such as `end` in words. */
  spoken?: string
  testID: string
  /** Its photo. */
  topo?: RowTopo
}

/** The photo or the icon's tile. */
const PICTURE = 42
/** How much of it counts for the height of the row. */
const PICTURE_ROOM = 36

/** An area, a block or a route as a row of a card that opens it: its photo or its icon, its name and what it is. */
// fallow-ignore-next-line complexity -- CRAP only: no component runner; drawn by its stories
export function LinkRow({
  bare = false,
  detail,
  end,
  facts,
  first = true,
  icon,
  last = true,
  name,
  onPress,
  photoComing = false,
  spoken,
  testID,
  topo,
}: Props) {
  const { border, muted, selected } = useTheme()
  const ground = useRowGround()
  const large = useWindowDimensions().fontScale > LARGE_TEXT
  return (
    <Pressable
      accessibilityLabel={[name, detail, facts, spoken].filter(Boolean).join(', ')}
      accessibilityRole="button"
      disabled={name == null}
      onPress={onPress}
      style={[groupRow(first, last), styles.row]}
      testID={testID}
    >
      {({ pressed }) => (
        <>
          {!bare && <View style={[StyleSheet.absoluteFill, ground]} />}
          {pressed && <View style={[StyleSheet.absoluteFill, { backgroundColor: selected }]} />}
          <View style={styles.picture}>
            <RowPicture icon={icon} loading={name == null || photoComing} size={PICTURE} topo={topo} />
          </View>
          <View style={{ flex: 1, gap: 2 }}>
            {name == null ? (
              <LoadingText maxFontSizeMultiplier={MAX_TEXT_SCALE} style={styles.name} value={undefined} />
            ) : (
              <ThemedText maxFontSizeMultiplier={MAX_TEXT_SCALE} style={styles.name}>
                {name}
              </ThemedText>
            )}
            {detail === null && (
              <LoadingText maxFontSizeMultiplier={MAX_TEXT_SCALE} style={styles.detail} value={undefined} width="40%" />
            )}
            {(detail || facts) && (
              <ThemedText maxFontSizeMultiplier={MAX_TEXT_SCALE} style={[styles.detail, { color: muted }]}>
                {[detail, facts].filter(Boolean).join(' · ')}
              </ThemedText>
            )}
            {large && end}
          </View>
          {!large && end}
          <Icon color={muted} name="chevron-right" size={16} />
          {SEPARATOR && !last && <View style={[SEPARATOR, styles.separator, { backgroundColor: border }]} />}
        </>
      )}
    </Pressable>
  )
}

const styles = StyleSheet.create({
  detail: { fontSize: 13, lineHeight: 18 },
  name: { fontSize: 17, lineHeight: 22 },
  picture: { height: PICTURE, marginVertical: (PICTURE_ROOM - PICTURE) / 2, width: PICTURE },
  row: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: PICTURE_GAP,
    minHeight: 48,
    paddingHorizontal: GROUP.padding,
    paddingVertical: 11,
  },
  separator: { left: GROUP.padding + PICTURE + PICTURE_GAP },
})
