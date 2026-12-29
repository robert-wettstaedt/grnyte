import { StyleSheet, View } from 'react-native'
import { m } from '../../paraglide/messages'
import { Avatar } from '../../profile/Avatar'
import { ThemedText } from '../../theme/ThemedText'
import { useTheme } from '../../theme/useTheme'
import { MAX_TEXT_SCALE } from '../../ui/a11y/textScale'
import { GROUP, groupRow, SEPARATOR, useGroupColors } from '../../ui/group'
import type { RoutePage } from '../data/routePage'

type Props = Pick<RoutePage, 'firstAscents' | 'firstAscentYear'>

/** Who climbed a route first, a row each, and the year. */
// fallow-ignore-next-line complexity -- CRAP only: no component runner; drawn by its stories
export function FirstAscent({ firstAscents, firstAscentYear: year }: Props) {
  const { border, muted } = useTheme()
  const { group } = useGroupColors()
  const last = firstAscents.length - Number(year == null)
  const look = (index: number) => [groupRow(index === 0, index === last), styles.row, { backgroundColor: group }]
  return (
    <View>
      {firstAscents.map(({ name }, index) => (
        <View accessibilityLabel={name} accessible key={index} style={look(index)}>
          <Avatar name={name} size={AVATAR} />
          <ThemedText maxFontSizeMultiplier={MAX_TEXT_SCALE} style={styles.words}>
            {name}
          </ThemedText>
          {SEPARATOR && index < last && (
            <View style={[SEPARATOR, { backgroundColor: border, left: GROUP.padding + AVATAR + GAP }]} />
          )}
        </View>
      ))}
      {year != null && (
        <View accessible style={look(last)}>
          <ThemedText maxFontSizeMultiplier={MAX_TEXT_SCALE} style={styles.words}>
            {m.routes_form_faYearLabel()}
          </ThemedText>
          <ThemedText maxFontSizeMultiplier={MAX_TEXT_SCALE} style={[styles.year, { color: muted }]}>
            {year}
          </ThemedText>
        </View>
      )}
    </View>
  )
}

const AVATAR = 30
const GAP = 12

const styles = StyleSheet.create({
  row: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: GAP,
    minHeight: 48,
    paddingHorizontal: GROUP.padding,
    paddingVertical: 9,
  },
  words: { flex: 1, fontSize: 17, lineHeight: 22 },
  year: { fontSize: 17, fontVariant: ['tabular-nums'], lineHeight: 22 },
})
