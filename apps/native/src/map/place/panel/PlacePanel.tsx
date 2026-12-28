import { GlassView, isLiquidGlassAvailable } from 'expo-glass-effect'
import { useState } from 'react'
import { Animated, Platform, StyleSheet, useColorScheme, useWindowDimensions } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { OnGlass } from '../../../ui/kind/rowGround'
import { useSpring } from '../../../ui/motion/useSpring'
import { usePlacesOpen } from '../places'
import { PlaceStack } from '../PlaceStack'
import { SheetHandle } from '../sheet/SheetHandle'
import { CARD_WIDTH, floats, HALF, PANEL_GAP, PANEL_WIDTH } from '../surface'
import { useGround } from '../useGround'
import { useCardDrag } from './useCardDrag'

const CORNER = 28

/** The open place at the side of the map: a panel on a large window, which comes in from the side, and on a phone held
 *  sideways a card that comes in from below and goes down to its header. `bottom` and `top` are covered: by the tab bar, and by the search row while it shows. */
// fallow-ignore-next-line complexity -- CRAP only: no component runner; checked on devices
export function PlacePanel({ bottom, top }: { bottom: number; top: number }) {
  const { back, header, history, moveTo, rest, surface, typing } = usePlacesOpen()
  const scheme = useColorScheme() === 'dark' ? 'dark' : 'light'
  const insets = useSafeAreaInsets()
  const window = useWindowDimensions()
  const ground = useGround()
  const card = surface === 'card'
  const clear = floats(surface, Platform.OS)
  const open = history.visits.length > 0
  // Once closed, it leaves with what it showed.
  const [visits, setVisits] = useState(history.visits)
  if (open && visits !== history.visits) setVisits(history.visits)

  const width = card ? CARD_WIDTH : PANEL_WIDTH
  const frame = {
    bottom: clear ? Math.max(bottom, PANEL_GAP) : 0,
    left: card ? Math.max(insets.left, PANEL_GAP) : insets.left + PANEL_GAP,
    top: Math.max(top, card && clear ? insets.bottom : 0, PANEL_GAP),
  }
  const translateX = useSpring(open || card ? 0 : -frame.left - width)
  const translateY = useSpring(open || !card ? 0 : window.height)
  const down = Math.max(0, window.height - frame.top - frame.bottom - header - (clear ? 0 : insets.bottom))
  const { handlers, place } = useCardDrag({
    down,
    grip: frame.top + header,
    onRest: (lowered) => moveTo(lowered ? 0 : HALF),
    to: card && rest === 0 ? down : 0,
  })
  return (
    // Its bottom edge stays where it is and cuts off what goes down.
    <Animated.View
      // Under the search list it is out of reach too.
      accessibilityElementsHidden={!open || typing}
      importantForAccessibility={open && !typing ? 'auto' : 'no-hide-descendants'}
      pointerEvents={open ? 'box-none' : 'none'}
      style={[
        styles.frame,
        frame,
        clear && styles.floats,
        { transform: [{ translateX }, { translateY }], width },
        // The search list over it is glass too, and it would show through. Glass can stay away after an opacity of 0.
        typing && { left: -width },
      ]}
      testID="placePanel"
    >
      <Animated.View {...(card && handlers)} style={{ flex: 1, transform: [{ translateY: place }] }}>
        <GlassView
          colorScheme={scheme}
          style={[styles.glass, clear && !card && styles.floats, { backgroundColor: ground }]}
        >
          {card && <SheetHandle lowered={rest === 0} onPress={() => moveTo(rest === 0 ? HALF : 0)} />}
          {/* A new one each time it opens, or the place it left with slides out as it comes in. */}
          <OnGlass value={isLiquidGlassAvailable()}>
            <PlaceStack background={ground} key={visits[0]?.id} onBack={back} visits={visits} />
          </OnGlass>
        </GlassView>
      </Animated.View>
    </Animated.View>
  )
}

const styles = StyleSheet.create({
  floats: { borderBottomLeftRadius: CORNER, borderBottomRightRadius: CORNER },
  frame: { overflow: 'hidden', position: 'absolute' },
  glass: { borderTopLeftRadius: CORNER, borderTopRightRadius: CORNER, flex: 1, overflow: 'hidden' },
})
