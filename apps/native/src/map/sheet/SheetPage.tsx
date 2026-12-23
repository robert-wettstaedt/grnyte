import { isLiquidGlassAvailable } from 'expo-glass-effect'
import { Stack } from 'expo-router'
import type { ReactNode } from 'react'
import { Platform, PlatformColor, useWindowDimensions, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { usePlacesOpen } from '../place/places'
import { surfaceOf } from '../place/surface'
import { SheetHeader } from './SheetHeader'

interface Props {
  children: ReactNode
  title: string
}

/** One of the map's own sheets under the header a place has. */
// fallow-ignore-next-line complexity -- CRAP only: no component runner; checked on devices
export function SheetPage({ children, title }: Props) {
  const { closeSheet } = usePlacesOpen()
  const insets = useSafeAreaInsets()
  const surface = surfaceOf(useWindowDimensions())
  // iOS fills the screen of a phone held sideways, without its glass: the header then needs the list's own ground.
  const glass = isLiquidGlassAvailable() && surface !== 'card'
  const backgroundColor = Platform.OS === 'ios' && !glass ? PlatformColor('systemGroupedBackground') : undefined
  return (
    // As a place's page: a list straight inside the sheet would be stretched over the header.
    <View collapsable={false} style={{ backgroundColor, flex: 1 }}>
      <Stack.Screen options={{ headerShown: false }} />
      <View style={{ paddingLeft: insets.left, paddingRight: insets.right }}>
        <SheetHeader facts="" onClose={closeSheet} title={title} />
      </View>
      {children}
    </View>
  )
}
