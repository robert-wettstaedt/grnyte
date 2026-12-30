import { getGradeBand, getGradeColor, GRADE_TEXT_COLORS, UNGRADED_TEXT_COLOR } from '@grnyte/shared/theme/colors'
import { StyleSheet, Text, useWindowDimensions, View } from 'react-native'
import Animated, { LayoutAnimationConfig } from 'react-native-reanimated'
import { ASCENT_TYPES, type AscentType } from '../../ascents/types'
import { ActionButton } from '../../auth/ui/ActionButton'
import { m } from '../../paraglide/messages'
import { gradeWords } from '../../route/gradeWords'
import { TypeMark } from '../../route/row/TypeMark'
import { ThemedText } from '../../theme/ThemedText'
import { useTheme } from '../../theme/useTheme'
import { LARGE_TEXT } from '../../ui/a11y/textScale'
import { useLayoutMotion } from '../../ui/motion/useLayoutMotion'
import { GradePill } from '../../ui/pill/GradePill'
import { PressableRow } from '../../ui/press/PressableRow'

type Props = {
  /** As it reads, a dash without one. Left out until the grades have arrived. */
  grade: string | undefined
  gradeFk: number | undefined
  /** Its line is the marked one. */
  marked: boolean
  name: string
  /** The number at the foot of its line. */
  number: number
  /** Opens the route's page. */
  onDetails: () => void
  onLayout?: (row: { height: number; y: number }) => void
  /** Shows its block on the map. */
  onMap: () => void
  onPress: () => void
  /** A line above it, from where the names start: every row but the first. */
  separated: boolean
  /** How the reader did on it. */
  type?: AscentType
}

/** The most the grade and the icon beside it grow with the system's text size. */
const GROWS = 1.5
/** Where the names start. */
const INDENT = 56
/** A button at the usual text size. Its own height comes a frame late, and the row would open in two steps. */
const BUTTON = process.env.EXPO_OS === 'android' ? 48 : 34
/** Android's button has 8 of its touch area below it. */
const BELOW = process.env.EXPO_OS === 'android' ? 4 : 12

/**
 * A route drawn on the photo: its number as on its line, its name, how the reader did and its grade. A press marks the line, and the row
 * opens for its buttons.
 */
// fallow-ignore-next-line complexity -- CRAP only: no component runner; drawn by its stories
export function TopoRouteRow({
  grade,
  gradeFk,
  marked,
  name,
  number,
  onDetails,
  onLayout,
  onMap,
  onPress,
  separated,
  type,
}: Props) {
  const { muted, selected } = useTheme()
  const motion = useLayoutMotion()
  const large = useWindowDimensions().fontScale > LARGE_TEXT
  const band = getGradeBand(gradeFk)
  return (
    // Its height moves with the rows below.
    <Animated.View
      layout={motion.spring}
      onLayout={({ nativeEvent }) => onLayout?.(nativeEvent.layout)}
      style={[{ overflow: 'hidden' }, marked && { backgroundColor: selected }]}
    >
      <PressableRow
        accessibilityLabel={[`${number}. ${name}`, type && ASCENT_TYPES[type].went(), gradeWords(grade)]
          .filter(Boolean)
          .join(', ')}
        accessibilityRole="button"
        accessibilityState={{ selected: marked }}
        onPress={onPress}
        style={{
          alignItems: 'center',
          flexDirection: 'row',
          gap: 12,
          minHeight: 48,
          paddingHorizontal: 16,
          paddingVertical: 8,
        }}
        testID={`topoRoute-${number}`}
      >
        {separated && (
          // The sheet's ground is darker than a surface: the border colour is lost on it.
          <View
            style={{
              backgroundColor: muted,
              height: StyleSheet.hairlineWidth,
              left: INDENT,
              opacity: 0.5,
              position: 'absolute',
              right: 0,
              top: 0,
            }}
          />
        )}
        <View
          style={{
            alignItems: 'center',
            backgroundColor: getGradeColor(gradeFk),
            borderRadius: 14,
            height: 28,
            justifyContent: 'center',
            minWidth: 28,
            // Two digits fit the disc, so every name starts at one line.
            paddingHorizontal: 4,
          }}
        >
          <Text
            maxFontSizeMultiplier={1.3}
            style={{
              color: band == null ? UNGRADED_TEXT_COLOR : GRADE_TEXT_COLORS[band - 1],
              fontSize: 15,
              fontWeight: '700',
            }}
          >
            {number}
          </Text>
        </View>
        <ThemedText style={{ flex: 1, fontSize: 17, lineHeight: 22 }}>{name}</ThemedText>
        <View style={{ alignItems: 'center', flexDirection: 'row' }}>
          <TypeMark grows={GROWS} type={type} />
          {grade != null && <GradePill gradeId={gradeFk} grows={GROWS} label={grade} />}
        </View>
      </PressableRow>
      {/* A row that is marked on arrival is open from the start. */}
      <LayoutAnimationConfig skipEntering>
        {marked && (
          <Animated.View
            entering={motion.fadeIn}
            exiting={motion.fadeOut}
            style={{
              flexDirection: large ? 'column' : 'row',
              flexWrap: large ? 'nowrap' : 'wrap',
              gap: 8,
              minHeight: BUTTON + BELOW,
              paddingBottom: BELOW,
              paddingHorizontal: 16,
              paddingLeft: INDENT,
            }}
          >
            {/* Across the row its label wraps, where a very large one would leave the screen. The key: a `Host` reads it once. */}
            <ActionButton
              inline={!large}
              key={`map-${large}`}
              label={m.map_showOnMap()}
              neutral
              onPress={onMap}
              outlined
              small
              testID={`topoRoute-${number}-map`}
            />
            <ActionButton
              inline={!large}
              key={`details-${large}`}
              label={m.routes_showDetails()}
              onPress={onDetails}
              small
              testID={`topoRoute-${number}-details`}
            />
          </Animated.View>
        )}
      </LayoutAnimationConfig>
    </Animated.View>
  )
}
