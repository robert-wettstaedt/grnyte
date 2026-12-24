import { Platform, StyleSheet, View } from 'react-native'
import { SafeAreaInsetsContext, useSafeAreaInsets } from 'react-native-safe-area-context'
import { CARD_WIDTH, PANEL_GAP, PANEL_WIDTH } from '../../map/place/surface'
import type { Size } from '../../media/viewer/page/zoom'
import { FLOATING } from './heights'
import { SheetGround } from './SheetGround'
import type { SheetParts } from './SheetOver'

/** The list as a panel on the leading side of `window`, in one that is wide or low: nothing is dragged. */
export function PanelBeside({
  above,
  children,
  floating,
  narrow,
  top,
  window,
}: Omit<SheetParts, 'aspect'> & {
  narrow: boolean
  /** Kept clear above the panel: a header's button. */ top: number
  window: Size
}) {
  const insets = useSafeAreaInsets()
  const width = narrow ? CARD_WIDTH : PANEL_WIDTH
  // Android's bar stands clear of the system's own at the bottom. iOS's gap covers that already.
  const kept = floating == null ? 0 : FLOATING + (Platform.OS === 'android' ? insets.bottom : 0)
  const edge = Math.max(insets.left, insets.right, PANEL_GAP)
  // Below the header as well: its fade and title would lie over the photo's top.
  const box = {
    height: Math.max(0, window.height - top - kept),
    width: Math.max(0, window.width - width - PANEL_GAP - 2 * edge),
  }
  return (
    <View style={{ flex: 1, flexDirection: 'row', gap: PANEL_GAP, paddingHorizontal: edge }}>
      <SheetGround
        style={{
          borderRadius: 28,
          marginBottom: Math.max(insets.bottom, PANEL_GAP),
          marginTop: top + PANEL_GAP,
          overflow: 'hidden',
          paddingTop: PANEL_GAP,
          width,
          // Over a photo enlarged past its room.
          zIndex: 1,
        }}
      >
        {children(0)}
      </SheetGround>
      <View style={{ marginTop: top, width: box.width }}>
        <View style={box}>{above(box)}</View>
        {/* Under the photo and not over the rows. The page has kept the sides' insets already. */}
        <SafeAreaInsetsContext.Provider value={{ ...insets, left: 0, right: 0 }}>
          <View pointerEvents="box-none" style={StyleSheet.absoluteFill}>
            {floating?.(false)}
          </View>
        </SafeAreaInsetsContext.Provider>
      </View>
    </View>
  )
}
