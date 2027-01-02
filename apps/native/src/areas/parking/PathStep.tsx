import { formatMetres } from '@grnyte/shared/i18n/units'
import { useLocalSearchParams } from 'expo-router'
import { useHeaderHeight } from 'expo-router/react-navigation'
import { useRef, useState } from 'react'
import { AccessibilityInfo, Platform, useWindowDimensions, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { useReader } from '../../account/useReader'
import { confirmed, knocked } from '../../feedback/haptics'
import { useTitleBelow } from '../../forms/actions/bar'
import type { MapHandle } from '../../map/camera/view'
import { PathLayers } from '../../map/picker/PathLayers'
import { PickerPage } from '../../map/picker/PickerPage'
import { CARD_WIDTH } from '../../map/place/surface'
import { m } from '../../paraglide/messages'
import { getLocale } from '../../paraglide/runtime'
import { useWindowSize } from '../../shell/useWindowSize'
import { useParkingForm } from './parkingForm'
import { added, cleared, metresOf, minutesOf, pathStart, undone, type Point } from './path'
import { PathCard } from './PathCard'

const CARD_GAP = 16
/** The room a framed view keeps to the map's edges, and below the help at its top. */
const EDGE = 50
const HELP = 110

/** The pin's width, with air on both sides. */
const PIN = 62

// Queued: a press on Undo or "Clear" can take the button with the focus away, and iOS would cut the words off.
const say = (words: string) => AccessibilityInfo.announceForAccessibilityWithOptions(words, { queue: true })

const approachOf = (path: readonly Point[], imperial: boolean) => {
  if (path.length < 2) return undefined
  const metres = metresOf(path)
  return m.parking_approachLength({
    distance: formatMetres(metres, getLocale(), imperial),
    minutes: minutesOf(metres),
  })
}

/** The second page: the walking path from the parking spot, which may stay empty. Its checkmark saves both. */
// fallow-ignore-next-line complexity -- CRAP only: no component runner; its rules are path.test.ts; checked on devices
export function PathStep() {
  const { id } = useLocalSearchParams<{ id: string }>()
  const { imperial } = useReader()
  const { areaId, busy, onPoints, points, save, spot } = useParkingForm()
  const title = m.parking_stepPath()
  const below = useTitleBelow(title, true)
  const map = useRef<MapHandle>(null)
  const [help, setHelp] = useState(points.length < 2)
  const insets = useSafeAreaInsets()
  const header = useHeaderHeight()
  const narrow = useWindowSize().width === 'compact'
  const [card, setCard] = useState(0)
  const { fontScale, height, width } = useWindowDimensions()
  const top = Platform.OS === 'ios' ? 0 : header
  // The pin stands on the map's middle: the card ends below it, or beside it in a wide window.
  const cardWidth = Math.min(CARD_WIDTH, width / 2 - insets.left - CARD_GAP - PIN / 2)
  const room = narrow ? (height - top) / 2 - CARD_GAP : height - header - CARD_GAP
  const maxHeight = Math.max(0, room - insets.bottom - CARD_GAP)
  // What the card covers of the map: its bottom in a narrow window, its left in a wide one.
  const under = narrow ? insets.bottom + card + CARD_GAP : 0
  const beside = narrow ? 0 : insets.left + cardWidth + CARD_GAP
  if (spot == null || areaId == null) return null

  // fallow-ignore-next-line complexity -- CRAP only: no component runner; its rules are path.test.ts; checked on devices
  function add(at?: Point) {
    // A tap arrives late: one before a save must not draw a point the save left out.
    const point = at ?? map.current?.view()?.center
    if (busy || point == null) return
    const next = added(points, [point[0], point[1]])
    if (next === points) {
      knocked()
      setHelp(true)
      return say(m.parking_pathAimHint())
    }
    confirmed()
    setHelp(false)
    onPoints(next)
    say(m.parking_pointAdded({ approach: approachOf(next, imperial) ?? '' }))
  }

  return (
    <PickerPage
      bar={{
        action: { busy, label: m.common_save(), onPress: save, saves: true },
        // No `onCancel`: the system's way back to the first page on both. The path stays.
        onClear:
          busy || points.length < 2
            ? null
            : () => {
                onPoints(cleared(points))
                say(m.parking_pathCleared())
              },
        title,
        titleBelow: below != null,
      }}
      base={`/areas/${id}/parking/edit`}
      busy={busy}
      picker={{
        bottom: narrow ? under : undefined,
        extra: <PathLayers points={points} />,
        hint: { shown: help, text: m.parking_pathAimHint() },
        onTap: add,
      }}
      ref={map}
      start={({ located }) => {
        // The card's height decides what the start stays clear of.
        if (card === 0) return undefined
        const focus = pathStart({ areaId, located, spot })
        if (focus.extent == null) return focus
        const above = (Platform.OS === 'ios' ? header : 0) + HELP * Math.min(fontScale, 2)
        return { ...focus, padding: [above, EDGE, under + EDGE, beside + EDGE] }
      }}
    >
      <View
        onLayout={({ nativeEvent }) => setCard(nativeEvent.layout.height)}
        style={[
          { bottom: insets.bottom + CARD_GAP, left: insets.left + CARD_GAP, position: 'absolute' },
          narrow ? { right: insets.right + CARD_GAP } : { width: cardWidth },
        ]}
      >
        <PathCard
          approach={approachOf(points, imperial)}
          maxHeight={maxHeight}
          onAdd={() => add()}
          onUndo={() => {
            const next = undone(points)
            onPoints(next)
            say(m.parking_pointRemoved({ approach: approachOf(next, imperial) ?? '' }))
          }}
          title={below}
        />
      </View>
    </PickerPage>
  )
}
