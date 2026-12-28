import type { ComponentProps, ReactNode } from 'react'
import { StyleSheet, View } from 'react-native'
import Animated, { LayoutAnimationConfig } from 'react-native-reanimated'
import type { Ascent } from '../../../ascents/ascent'
import { RowPlaceholders } from '../../../loading/row/RowPlaceholders'
import { m } from '../../../paraglide/messages'
import { ThemedText } from '../../../theme/ThemedText'
import { useTheme } from '../../../theme/useTheme'
import { MAX_TEXT_SCALE } from '../../../ui/a11y/textScale'
import { GROUP, groupRow, useGroupColors } from '../../../ui/group'
import { useLayoutMotion } from '../../../ui/motion/useLayoutMotion'
import { SectionHeading } from '../../section/SectionHeading'
import { SectionNote } from '../../section/SectionNote'
import { SeeAllRow } from './SeeAllRow'

interface Props {
  /** Those the page shows, newest first. Neither while they load. */
  community: readonly Ascent[]
  /** All of the route's. */
  count: number
  mine: readonly Ascent[]
  /** Why there are no rows, in their place. */
  note?: ComponentProps<typeof SectionNote>
  onSeeAll: () => void
  renderRow: (ascent: Ascent, place: { first: boolean; last: boolean }) => ReactNode
}

/** Who climbed a route: the reader's ascent on its own, then others', and the way to all of them. */
// fallow-ignore-next-line complexity -- CRAP only: no component runner; drawn by its stories
export function AscentsPreview({ community, count, mine, note, onSeeAll, renderRow }: Props) {
  const { muted } = useTheme()
  const { group } = useGroupColors()
  const { fadeIn, fadeOut, spring } = useLayoutMotion()
  const groups = [mine, community].filter(({ length }) => length > 0)
  const rows = groups.flatMap((ascents, at) =>
    ascents.map((ascent, index) => ({
      ascent,
      first: index === 0,
      // The way to all of them is the last row of the last group.
      last: at < groups.length - 1 && index === ascents.length - 1,
      second: at > 0 && index === 0,
    })),
  )
  return (
    <>
      <SectionHeading title={m.ascents_title()}>
        {rows.length > 0 && (
          <ThemedText maxFontSizeMultiplier={MAX_TEXT_SCALE} style={[styles.count, { color: muted }]}>
            {count}
          </ThemedText>
        )}
      </SectionHeading>
      {/* Around both, so that the first ascent fades in too. */}
      <LayoutAnimationConfig skipEntering>
        {rows.length > 0 ? (
          <>
            {rows.map(({ ascent, second, ...place }) => (
              <Animated.View
                entering={fadeIn}
                exiting={fadeOut}
                key={ascent.uuid}
                layout={spring}
                style={second && styles.second}
              >
                {renderRow(ascent, place)}
              </Animated.View>
            ))}
            <Animated.View layout={spring}>
              <SeeAllRow count={count} onPress={onSeeAll} />
            </Animated.View>
          </>
        ) : (
          <View style={[groupRow(true, true), { backgroundColor: group }]}>
            {note ? (
              <SectionNote {...note} />
            ) : (
              <View style={styles.loading}>
                <RowPlaceholders count={2} lead="avatar" />
              </View>
            )}
          </View>
        )}
      </LayoutAnimationConfig>
    </>
  )
}

const styles = StyleSheet.create({
  count: { fontSize: 15, fontVariant: ['tabular-nums'], lineHeight: 20 },
  loading: { paddingHorizontal: GROUP.padding, paddingVertical: 4 },
  second: { marginTop: 12 },
})
