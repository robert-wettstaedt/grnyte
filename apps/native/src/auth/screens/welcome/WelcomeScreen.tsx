import { useRef, type ComponentRef } from 'react'
import { Platform, Text, useWindowDimensions, View, type LayoutChangeEvent } from 'react-native'
import { GestureDetector, GestureHandlerRootView } from 'react-native-gesture-handler'
import Animated, {
  useAnimatedRef,
  useAnimatedStyle,
  useDerivedValue,
  useScrollOffset,
  useSharedValue,
  type SharedValue,
} from 'react-native-reanimated'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { Logo } from '../../../logo/Logo'
import { m } from '../../../paraglide/messages'
import { useTheme } from '../../../theme/useTheme'
import { APP_NAME, termsAgree } from '../../message'
import { ActionButton } from '../../ui/ActionButton'
import { TermsLine } from '../../ui/TermsLine'
import { Backdrop } from './Backdrop'
import { BLOCK_GAP, CONTENT_WIDTH, landing, logoSize, type Layout } from './place'
import { useRock } from './rock/useRock'
import { land, NAME_RISES, rise, SETTLED, TAGLINE_RISES } from './timeline'

/** The app's first screen, as the installed web app's: what it is, then the two ways in. Its logo lands on moving rings. */
export function WelcomeScreen({
  clock,
  endedByItself = false,
  onCreateAccount,
  onLayoutKnown,
  onSignIn,
}: {
  /** The route's clock in seconds: the entrance begins at 0. */
  clock: SharedValue<number>
  /** The app is back here without the person signing out, which it says. */
  endedByItself?: boolean
  onCreateAccount: () => void
  /** The page has read its layout, so the clock may begin. */
  onLayoutKnown: () => void
  onSignIn: () => void
}) {
  const colors = useTheme()
  const insets = useSafeAreaInsets()
  const { height, width } = useWindowDimensions()
  const size = logoSize({ height, width })
  const scroller = useAnimatedRef<Animated.ScrollView>()
  const scroll = useScrollOffset(scroller)
  const content = useRef<ComponentRef<typeof View>>(null)
  const slot = useRef<ComponentRef<typeof View>>(null)
  const block = useRef<ComponentRef<typeof View>>(null)
  const buttons = useRef({ first: 0, second: 0 })
  const layout = useSharedValue<Layout>({ blockTop: 0, logoLeft: 0, logoTop: 0 })
  const known = useSharedValue(false)
  // The page's time. It is negative until the layout is read, so nothing shows before its place is final.
  const time = useDerivedValue(() => (known.get() ? clock.get() : -1))
  // The entrance's time stops where the page rests: from then on a frame works out the rings alone.
  const entrance = useDerivedValue(() => Math.min(time.get(), SETTLED))

  const { gesture, glows, knocks, press, rock } = useRock(time)

  // The native buttons report their height one layout late: only then are the logo's box and the block's top final.
  const read = () => {
    if (!buttons.current.first || !buttons.current.second) return
    if (!content.current || !slot.current || !block.current) return
    const origin = content.current.getBoundingClientRect()
    const logo = slot.current.getBoundingClientRect()
    layout.set({
      blockTop: block.current.getBoundingClientRect().y - origin.y,
      logoLeft: logo.x - origin.x,
      logoTop: logo.y - origin.y,
    })
    known.set(true)
    onLayoutKnown()
  }
  const sized = (button: 'first' | 'second', event: LayoutChangeEvent) => {
    buttons.current[button] = event.nativeEvent.layout.height
    read()
  }

  // The page shows as a whole: the buttons never stand alone while the logo waits for its place.
  const shown = useAnimatedStyle(() => ({ opacity: time.get() < 0 ? 0 : 1 }))
  const moved = useAnimatedStyle(() => {
    const way = landing({ ...layout.get(), safeTop: insets.top, size, window: { height, width } }, land(entrance.get()))
    const { x, y } = rock.get()
    // The finger's way comes on top of the landing's, so a rock that is touched in the entrance follows and lands at once.
    return {
      transform: [{ translateX: way.x + x }, { translateY: way.y + y }, { scale: way.scale * press.get() }],
    }
  })
  const nameRise = useRise(entrance, NAME_RISES)
  const taglineRise = useRise(entrance, TAGLINE_RISES)

  return (
    <GestureHandlerRootView style={{ backgroundColor: colors.background, flex: 1 }}>
      <Backdrop knocks={knocks} layout={layout} rock={rock} scroll={scroll} size={size} time={time} />
      {/* It scrolls where its lines do not fit: the largest text, or a phone on its side. */}
      <Animated.ScrollView contentContainerStyle={{ flexGrow: 1 }} ref={scroller}>
        <View
          collapsable={false}
          ref={content}
          style={{
            flexGrow: 1,
            paddingBottom: insets.bottom + 24,
            paddingLeft: insets.left + 24,
            paddingRight: insets.right + 24,
            paddingTop: insets.top + 24,
          }}
        >
          {/* Read again at a later layout. With only the window's width or the side insets changed, the column moves at its size. */}
          <Animated.View
            onLayout={read}
            style={[
              { alignSelf: 'center', flexGrow: 1, gap: BLOCK_GAP, maxWidth: CONTENT_WIDTH, width: '100%' },
              shown,
            ]}
          >
            {/* The group's size follows the window's height, the text size and the notice. */}
            {/* Isolated, so that the logo's `zIndex` lifts it over the texts and not over the buttons. */}
            <View
              onLayout={read}
              style={{ alignItems: 'center', flexGrow: 1, gap: 14, isolation: 'isolate', justifyContent: 'center' }}
            >
              {/* The box that is read is a plain view around the one that lands, so the landing is not in its numbers. */}
              <View collapsable={false} ref={slot} style={{ zIndex: 1 }}>
                <GestureDetector gesture={gesture}>
                  <Animated.View style={moved}>
                    <Logo glows={glows} size={size} time={entrance} />
                  </Animated.View>
                </GestureDetector>
              </View>
              {/* A screen reader finds the name and the tagline before they have risen: the outer views are its elements. */}
              <View accessibilityLabel={APP_NAME} accessibilityRole="header" accessible>
                <Animated.View style={nameRise}>
                  <Text
                    // One word: at the largest text it shrinks to the width, as it cannot break.
                    adjustsFontSizeToFit
                    numberOfLines={1}
                    style={{ color: colors.text, fontSize: 34, fontWeight: '700' }}
                  >
                    {APP_NAME}
                  </Text>
                </Animated.View>
              </View>
              <View accessibilityLabel={m.landing_tagline()} accessibilityRole="text" accessible>
                <Animated.View style={taglineRise}>
                  {/* The primary colour: the muted one has too little contrast where a ring passes behind it. */}
                  <Text style={{ color: colors.text, fontSize: 16, textAlign: 'center' }}>{m.landing_tagline()}</Text>
                </Animated.View>
              </View>
            </View>
            {/* The block: on the plain ground, where the rings have thinned out. */}
            <View collapsable={false} ref={block} style={{ gap: 16 }}>
              {endedByItself && (
                <Text
                  accessibilityLiveRegion="polite"
                  accessibilityRole="alert"
                  style={{
                    borderColor: colors.border,
                    borderRadius: 12,
                    borderWidth: 1,
                    color: colors.text,
                    fontSize: 14,
                    padding: 12,
                    textAlign: 'center',
                  }}
                  testID="notice"
                >
                  {m.auth_sessionEnded()}
                </Text>
              )}
              {/* Material's button keeps 4 dp of touch area above and below what it draws. */}
              <View style={{ gap: Platform.OS === 'android' ? 8 : 16 }}>
                <View onLayout={(event) => sized('first', event)}>
                  <ActionButton label={m.auth_createAccount()} onPress={onCreateAccount} testID="createAccount" />
                </View>
                <View onLayout={(event) => sized('second', event)}>
                  <ActionButton label={m.auth_welcomeSignIn()} onPress={onSignIn} outlined testID="signIn" />
                </View>
              </View>
              <TermsLine text={termsAgree()} />
            </View>
          </Animated.View>
        </View>
      </Animated.ScrollView>
    </GestureHandlerRootView>
  )
}

function useRise(time: SharedValue<number>, from: number) {
  return useAnimatedStyle(() => {
    const share = rise(time.get(), from)
    return { opacity: share, transform: [{ translateY: 8 * (1 - share) }] }
  })
}
