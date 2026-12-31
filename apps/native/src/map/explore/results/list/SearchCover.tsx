import { GlassView } from 'expo-glass-effect'
import { useIsFocused } from 'expo-router'
import { useEffect, useEffectEvent, useRef, type ComponentRef } from 'react'
import { BackHandler, Platform, ScrollView, StyleSheet, useColorScheme, useWindowDimensions, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { useTheme } from '../../../../theme/useTheme'
import { usePlacesOpen } from '../../../place/places'
import { FIELD, PANEL_GAP, PANEL_WIDTH } from '../../../place/surface'
import { useGround } from '../../../place/useGround'
import { useExplore } from '../../state'
import { SearchList } from './SearchList'

interface Props {
  /** What the tab bar covers, where it shows. */
  bottom: number
  /** The way out: Android's back, once the keyboard is closed. */
  onEnd: () => void
  /** A page is about to open over the list. */
  onLeave: () => void
  onPick: (text: string) => void
  /** What the search row covers. */
  top: number
}

/** The search list while a search is typed: over the whole map on a phone, below the search field on a large window,
 *  as high as its rows. */
export function SearchCover({ bottom, onEnd, onLeave, onPick, top }: Props) {
  const { background, border } = useTheme()
  const insets = useSafeAreaInsets()
  const { height } = useWindowDimensions()
  const panel = usePlacesOpen().surface === 'panel'
  // Apple's field is glass: the rows pass below it. Material's is solid, and they fade out before it.
  const under = !panel && Platform.OS === 'ios'
  const scheme = useColorScheme() === 'dark' ? 'dark' : 'light'
  const ground = useGround()
  const { found } = useExplore()
  const focused = useIsFocused()
  // Each answer starts at its top.
  const list = useRef<ComponentRef<typeof ScrollView>>(null)
  useEffect(() => list.current?.scrollTo({ animated: false, y: 0 }), [found.search])
  const end = useEffectEvent(onEnd)
  // Only while the map's screen is in front: a sheet over it has its own way back.
  useEffect(() => {
    if (!focused) return
    const listener = BackHandler.addEventListener('hardwareBackPress', () => {
      end()
      return true
    })
    return () => listener.remove()
  }, [focused])

  const gap = Math.max(top, PANEL_GAP)
  // iPadOS puts the search field at the right edge, Android's spans the map.
  const beside = Platform.OS === 'android' ? FIELD : { right: insets.right + PANEL_GAP, width: PANEL_WIDTH }
  const room = height - gap - Math.max(bottom, PANEL_GAP)
  const frame = panel
    ? {
        borderColor: border,
        borderRadius: 28,
        borderWidth: StyleSheet.hairlineWidth,
        // At most two thirds of the window high, as Material asks.
        maxHeight: Platform.OS === 'android' ? Math.min(room, (height * 2) / 3) : room,
      }
    : { flex: 1, paddingLeft: insets.left, paddingRight: insets.right, paddingTop: under ? 0 : top }
  // The panel's own look where it stands in its place.
  const Frame = panel ? GlassView : View
  return (
    <View pointerEvents="box-none" style={panel ? [styles.place, beside, { top: gap }] : StyleSheet.absoluteFill}>
      <Frame
        colorScheme={scheme}
        style={[styles.cover, frame, { backgroundColor: panel ? ground : background }]}
        testID="searchCover"
      >
        <ScrollView
          contentContainerStyle={{ paddingBottom: 16 + (panel ? 0 : insets.bottom), paddingTop: under ? top : 0 }}
          keyboardDismissMode="on-drag"
          keyboardShouldPersistTaps="handled"
          ref={list}
          scrollIndicatorInsets={{ top: under ? top : 0 }}
        >
          <SearchList onLeave={onLeave} onPick={onPick} />
        </ScrollView>
        {/* The rows fade out under the search field, not cut off below it. */}
        {!panel && !under && (
          <View
            pointerEvents="none"
            style={[styles.edge, { backgroundImage: `linear-gradient(${background}, ${background}00)`, top }]}
          />
        )}
      </Frame>
    </View>
  )
}

const styles = StyleSheet.create({
  cover: { overflow: 'hidden' },
  edge: { height: 12, left: 0, position: 'absolute', right: 0 },
  place: { position: 'absolute' },
})
