import type { IconName } from '@grnyte/shared/theme/icons'
import type { ReactNode } from 'react'
import { StyleSheet, useWindowDimensions, View } from 'react-native'
import Animated, { type CSSTransitionProperties } from 'react-native-reanimated'
import { Icon } from '../../icons/Icon'
import { LoadingText } from '../../loading/LoadingText'
import { useReducedMotion } from '../../loading/reducedMotion'
import { SelectMark } from '../../select/SelectMark'
import { ThemedText } from '../../theme/ThemedText'
import { useTheme } from '../../theme/useTheme'
import type { RowTopo } from '../../topo/data/topoQuery'
import { LARGE_TEXT, MAX_TEXT_SCALE } from '../a11y/textScale'
import { GROUP, groupRow, PICTURE_GAP, SEPARATOR } from '../group'
import { FADE, SLIDE, SPRING_CURVE } from '../motion/useLayoutMotion'
import { PressableRow } from '../press/PressableRow'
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
  onLongPress?: () => void
  /** Left out, it only names the place: no arrow, and nothing to press. */
  onPress?: () => void
  /** Nobody knows yet whether there is a photo. */
  photoComing?: boolean
  /** Whether it is ticked, in a list in select mode: a mark before it, no arrow, and a checkbox to a screen reader.
   *  `null` while its list is not: the mark and the arrow slide as the mode changes. */
  selected?: boolean | null
  /** What only a screen reader says, such as `end` in words. */
  spoken?: string
  testID: string
  /** Its photo. */
  topo?: RowTopo
}

/** The photo or the icon's tile. */
export const PICTURE = 42
/** How much of it counts for the height of the row. */
const PICTURE_ROOM = 36
/** The room of the mark before a row that can be ticked. */
const MARK = 24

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
  onLongPress,
  onPress,
  photoComing = false,
  selected,
  spoken,
  testID,
  topo,
}: Props) {
  const { border, muted, tint } = useTheme()
  const still = useReducedMotion()
  const ground = useRowGround()
  const large = useWindowDimensions().fontScale > LARGE_TEXT
  const marked = selected != null
  const slide: CSSTransitionProperties = {
    transitionDuration: still ? 0 : SLIDE,
    transitionProperty: ['left', 'marginLeft', 'marginRight', 'opacity', 'width'],
    transitionTimingFunction: SPRING_CURVE,
  }
  return (
    <PressableRow
      accessibilityLabel={[name, detail, facts, spoken].filter(Boolean).join(', ')}
      accessibilityRole={marked ? 'checkbox' : onPress ? 'button' : undefined}
      accessibilityState={marked ? { checked: selected } : undefined}
      disabled={name == null || onPress == null}
      onLongPress={onLongPress}
      onPress={onPress}
      style={[groupRow(first, last), LINK_ROW.row, !bare && ground]}
      testID={testID}
    >
      {selected !== undefined && (
        <Animated.View
          pointerEvents="none"
          style={[
            StyleSheet.absoluteFill,
            { backgroundColor: tint, opacity: selected ? 0.12 : 0 },
            { transitionDuration: still ? 0 : FADE, transitionProperty: 'opacity' },
          ]}
        />
      )}
      {selected !== undefined && (
        <Animated.View
          style={[
            LINK_ROW.mark,
            { marginRight: marked ? 0 : -PICTURE_GAP, opacity: marked ? 1 : 0, width: marked ? MARK : 0 },
            slide,
          ]}
        >
          <SelectMark selected={selected === true} />
        </Animated.View>
      )}
      <View style={LINK_ROW.picture}>
        <RowPicture icon={icon} loading={name == null || photoComing} size={PICTURE} topo={topo} />
      </View>
      <View style={LINK_ROW.words}>
        {name == null ? (
          <LoadingText maxFontSizeMultiplier={MAX_TEXT_SCALE} style={LINK_ROW.name} value={undefined} />
        ) : (
          <ThemedText maxFontSizeMultiplier={MAX_TEXT_SCALE} style={LINK_ROW.name}>
            {name}
          </ThemedText>
        )}
        {detail === null && (
          <LoadingText maxFontSizeMultiplier={MAX_TEXT_SCALE} style={LINK_ROW.detail} value={undefined} width="40%" />
        )}
        {(detail || facts) && (
          <ThemedText maxFontSizeMultiplier={MAX_TEXT_SCALE} style={[LINK_ROW.detail, { color: muted }]}>
            {[detail, facts].filter(Boolean).join(' · ')}
          </ThemedText>
        )}
        {large && end}
      </View>
      {!large && end}
      {onPress &&
        (selected === undefined ? (
          <Icon color={muted} name="chevron-right" size={16} />
        ) : (
          <Animated.View
            style={[
              LINK_ROW.arrow,
              { marginLeft: marked ? -PICTURE_GAP : 0, opacity: marked ? 0 : 1, width: marked ? 0 : 16 },
              slide,
            ]}
          >
            <Icon color={muted} name="chevron-right" size={16} />
          </Animated.View>
        ))}
      {SEPARATOR && !last && (
        <Animated.View
          style={[
            SEPARATOR,
            LINK_ROW.separator,
            marked && LINK_ROW.separatorMarked,
            { backgroundColor: border },
            selected !== undefined && slide,
          ]}
        />
      )}
    </PressableRow>
  )
}

/** The measures of a row that stands for a place, for any other row that lists places. */
export const LINK_ROW = StyleSheet.create({
  arrow: { overflow: 'hidden' },
  detail: { fontSize: 13, lineHeight: 18 },
  mark: { alignItems: 'center', overflow: 'hidden' },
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
  separatorMarked: { left: GROUP.padding + MARK + PICTURE_GAP + PICTURE + PICTURE_GAP },
  words: { flex: 1, gap: 2 },
})
