import { GlassView } from 'expo-glass-effect'
import { useIsFocused } from 'expo-router'
import { useEffect, useEffectEvent, useRef, type ComponentRef } from 'react'
import { BackHandler, Platform, ScrollView, StyleSheet, useColorScheme, useWindowDimensions, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { useLater } from '../../../loading/useLater'
import { m } from '../../../paraglide/messages'
import { useTheme } from '../../../theme/useTheme'
import { useAnnounce } from '../../../ui/a11y/useAnnounce'
import { usePlacesOpen } from '../../place/places'
import { PANEL_GAP, PANEL_WIDTH } from '../../place/surface'
import { useGround } from '../../place/useGround'
import { useExplore } from '../state'
import { SearchList } from './SearchList'

/** How long a text stands before its count is read out. */
const RESTED_MS = 1000

interface Props {
  /** What the tab bar covers, where it shows. */
  bottom: number
  /** The way out: Android's back, once the keyboard is closed. */
  onEnd: () => void
  onPick: (text: string) => void
  /** What the search row covers. */
  top: number
}

/** The search list while a search is typed: over the whole map on a phone, below the search field on a large window,
 *  as high as its rows. */
export function SearchCover({ bottom, onEnd, onPick, top }: Props) {
  const { background, border } = useTheme()
  const insets = useSafeAreaInsets()
  const { height } = useWindowDimensions()
  const panel = usePlacesOpen().surface === 'panel'
  // Apple's field is glass: the rows pass below it. Material's is solid, and they fade out before it.
  const under = !panel && Platform.OS === 'ios'
  const scheme = useColorScheme() === 'dark' ? 'dark' : 'light'
  const ground = useGround()
  // Spoken once the typing has rested: a screen reader's focus is in the field.
  const { found } = useExplore()
  const focused = useIsFocused()
  const said = useLater(spokenOf(found), RESTED_MS)
  useAnnounce((focused && said) || undefined)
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

  const frame = panel
    ? {
        borderColor: border,
        borderRadius: 28,
        borderWidth: StyleSheet.hairlineWidth,
        maxHeight: height - Math.max(top, PANEL_GAP) - Math.max(bottom, PANEL_GAP),
        // Where the system puts the search field on a large window.
        right: insets.right + PANEL_GAP,
        top: Math.max(top, PANEL_GAP),
        width: PANEL_WIDTH,
      }
    : {
        bottom: 0,
        left: 0,
        paddingLeft: insets.left,
        paddingRight: insets.right,
        paddingTop: under ? 0 : top,
        right: 0,
        top: 0,
      }
  // The panel's own look where it stands in its place.
  const Frame = panel ? GlassView : View
  return (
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
        <SearchList onPick={onPick} />
      </ScrollView>
      {/* The rows fade out under the search field, not cut off below it. */}
      {!panel && !under && (
        <View
          pointerEvents="none"
          style={[styles.edge, { backgroundImage: `linear-gradient(${background}, ${background}00)`, top }]}
        />
      )}
    </Frame>
  )
}

/** What a screen reader hears of an answer. */
function spokenOf({ pending, results, search, state }: ReturnType<typeof useExplore>['found']): string {
  if (state === 'results') return m.search_resultCount({ count: results.length })
  // The one before stays while the next is read: it is not the answer to what was just typed.
  return state === 'none' && !pending ? m.search_noResults({ query: search ?? '' }) : ''
}

const styles = StyleSheet.create({
  cover: { overflow: 'hidden', position: 'absolute' },
  edge: { height: 12, left: 0, position: 'absolute', right: 0 },
})
