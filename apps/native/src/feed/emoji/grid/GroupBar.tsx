import { useState } from 'react'
import { StyleSheet, View } from 'react-native'
import Animated, { useAnimatedStyle, withSpring } from 'react-native-reanimated'
import { Icon } from '../../../icons/Icon'
import { useReducedMotion } from '../../../loading/reducedMotion'
import { useTheme } from '../../../theme/useTheme'
import { ROW_SPRING } from '../../../ui/motion/useLayoutMotion'
import { PressableButton } from '../../../ui/press/PressableButton'
import { CELL } from './EmojiCells'
import { GROUPS } from './groups'

interface Props {
  /** The group one looks at. */
  active: number
  onGo: (group: number) => void
}

const SHOWN = GROUPS.flatMap((group, index) => (group ? { ...group, index } : []))

/** An icon for each group of emoji, which jumps to it. */
export function GroupBar({ active, onGo }: Props) {
  const { muted, selected, text } = useTheme()
  const still = useReducedMotion()
  const [width, setWidth] = useState(0)
  const x = (SHOWN.findIndex(({ index }) => index === active) * width) / SHOWN.length
  const moved = useAnimatedStyle(() => ({ transform: [{ translateX: still ? x : withSpring(x, ROW_SPRING) }] }))
  return (
    <View onLayout={({ nativeEvent }) => setWidth(nativeEvent.layout.width)} style={styles.bar}>
      {/* Only once it knows its place, or it would slide there as the sheet opens. */}
      {width > 0 && (
        <Animated.View style={[styles.place, { width: width / SHOWN.length }, moved]}>
          <View style={[styles.ground, { backgroundColor: selected }]} />
        </Animated.View>
      )}
      {SHOWN.map(({ icon, index, title }) => (
        <PressableButton
          accessibilityLabel={title()}
          accessibilityLargeContentTitle={title()}
          accessibilityRole="button"
          accessibilityShowsLargeContentViewer
          accessibilityState={{ selected: index === active }}
          atOnce
          key={index}
          onPress={() => onGo(index)}
          round
          style={styles.group}
          testID={`emoji-group-${index}`}
        >
          <Icon color={index === active ? text : muted} name={icon} size={22} />
        </PressableButton>
      ))}
    </View>
  )
}

const GROUND = 36

const styles = StyleSheet.create({
  // Nine icons across a tablet would lie far apart.
  bar: { alignSelf: 'center', flexDirection: 'row', maxWidth: 480, width: '100%' },
  ground: { borderRadius: GROUND / 2, height: GROUND, width: GROUND },
  group: { alignItems: 'center', flex: 1, height: CELL, justifyContent: 'center' },
  place: { alignItems: 'center', height: CELL, justifyContent: 'center', position: 'absolute' },
})
