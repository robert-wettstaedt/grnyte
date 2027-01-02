import { isLiquidGlassAvailable } from 'expo-glass-effect'
import { useLocalSearchParams, useNavigation } from 'expo-router'
import { StackActions } from 'expo-router/react-navigation'
import { useEffect, useEffectEvent, useState } from 'react'
import { Platform, useWindowDimensions, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { RESULTS } from '../../../map/place/history/history'
import { usePlacesOpen } from '../../../map/place/places'
import { PlaceStack } from '../../../map/place/PlaceStack'
import { SheetHandle } from '../../../map/place/sheet/SheetHandle'
import { SolidGround } from '../../../map/place/sheet/SolidGround'
import { FULL, turnsSolid } from '../../../map/place/surface'
import { useGround } from '../../../map/place/useGround'
import { OnGlass } from '../../../ui/kind/rowGround'

/** The sheet of the open place. `/explore/place?open=block-12` opens that one. */
// fallow-ignore-next-line complexity -- CRAP only: no component runner; checked on devices
export default function PlaceSheet() {
  const { open: linked } = useLocalSearchParams<{ open?: string | string[] }>()
  const { back, history, moveTo, open, rest, setUp, wanted } = usePlacesOpen()
  const navigation = useNavigation()
  const ground = useGround()
  // Once closed, the sheet slides away with what it showed.
  const [visits, setVisits] = useState(history.visits)
  if (history.visits.length > 0 && visits !== history.visits) setVisits(history.visits)

  const follow = useEffectEvent((key: string) => {
    open(key)
    // Or the same link would do nothing the second time.
    navigation.dispatch({ payload: { params: { open: undefined } }, type: 'SET_PARAMS' })
  })
  useEffect(() => {
    if (typeof linked === 'string') follow(linked)
  }, [linked])

  const onUp = useEffectEvent(setUp)
  useEffect(() => {
    onUp(true)
    return () => onUp(false)
  }, [])

  // Itself, also from under a page.
  const leave = useEffectEvent(() => navigation.dispatch({ ...StackActions.pop(), target: navigation.getState()?.key }))
  const leaving = !wanted && typeof linked !== 'string'
  useEffect(() => {
    if (leaving) leave()
  }, [leaving])

  const full = rest === FULL
  const { height } = useWindowDimensions()
  const { top } = useSafeAreaInsets()
  const [sheet, setSheet] = useState(height)
  // A new sheet is as tall as the window until it has its place: until then what it rests at counts.
  const solid = sheet < height ? turnsSolid(sheet, { height, top }) : full
  return (
    <View
      // iOS tells each step while the sheet is pulled.
      onLayout={({ nativeEvent }) => setSheet(nativeEvent.layout.height)}
      style={{ backgroundColor: ground, flex: 1 }}
    >
      {/* The results are rows without a card. */}
      <SolidGround shown={solid && visits.at(-1)?.key !== RESULTS} />
      {/* iOS draws its own. */}
      {Platform.OS === 'android' && <SheetHandle lowered={rest === 0} onPress={() => moveTo(full ? 0 : rest + 1)} />}
      <OnGlass value={isLiquidGlassAvailable() && !solid}>
        <PlaceStack background={ground} onBack={back} visits={visits} />
      </OnGlass>
    </View>
  )
}
