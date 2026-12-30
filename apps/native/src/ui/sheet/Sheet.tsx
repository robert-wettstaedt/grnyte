import { BottomSheet, type BottomSheetMethods } from '@expo/ui/community/bottom-sheet'
import { frame, ignoreSafeArea } from '@expo/ui/swift-ui/modifiers'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Keyboard, Platform, StyleSheet, View, type ViewStyle } from 'react-native'
import { RoundButton } from '../../button/RoundButton'
import { m } from '../../paraglide/messages'
import { useWindowSize } from '../../shell/useWindowSize'
import { ThemedText } from '../../theme/ThemedText'
import { useTheme } from '../../theme/useTheme'

export interface SheetProps {
  children: ReactNode
  /** Its content stands in groups (`useSheetGroupColors`), which vanish on iOS's own ground at full height. */
  grouped?: boolean
  onClose: () => void
  open: boolean
  /** Half the screen and then all of it, for a list that scrolls and pads its end by the safe area. Else as high as
   *  its content. */
  tall?: boolean
  title: string
}

const TALL = ['50%', '100%']
// On its side an iPhone shows every sheet over the whole screen, with low content in its middle.
const AT_THE_TOP = [frame({ alignment: 'top', maxHeight: Infinity })]
const TO_THE_EDGE = [ignoreSafeArea({ edges: 'bottom', regions: 'container' })]
// Expo's sheet first lays it out as wide as the window, and Material's own is never wider than this.
const WIDTH: ViewStyle = Platform.OS === 'android' ? { alignSelf: 'center', maxWidth: 640, width: '100%' } : {}

/** The system's sheet over the page, for a part of it that needs no address of its own. */
export function Sheet({ children, grouped = false, onClose, open, tall = false, title }: SheetProps) {
  const { surface } = useTheme()
  // Half of a phone on its side has no room for a list, so there it opens at its full height.
  const low = useWindowSize().height === 'compact'
  const first = low ? 1 : 0
  // Nothing until the first time, and then it stays: taken away sooner, it could not close with the system's motion.
  const [used, setUsed] = useState(open)
  if (open && !used) setUsed(true)
  const sheet = useRef<BottomSheetMethods>(null)
  const phase = useRef<'closed' | 'closing' | 'open'>('closed')
  const [closings, setClosings] = useState(0)
  // Not by `index`: Android would take the sheet away without its motion. Asked for again while it closes, it
  // finishes that first and `closings` brings it back.
  useEffect(() => {
    if (open && phase.current === 'closed') {
      phase.current = 'open'
      // A field that keeps the focus behind it scrolls its page to itself: on Android at once, on iOS on closing.
      Keyboard.dismiss()
      sheet.current?.snapToIndex(first)
    } else if (!open && phase.current === 'open') {
      phase.current = 'closing'
      sheet.current?.close()
    }
  }, [closings, first, open])
  const closed = () => {
    const asked = phase.current === 'closing'
    phase.current = 'closed'
    setClosings(closings + 1)
    if (!asked || !open) onClose()
  }
  return (
    used && (
      // Takes a tap in the sheet, or it would also press what the sheet is rendered in, such as the row behind it. Not
      // inside the sheet: iOS stops a list from scrolling while a view above it has the touch.
      <View
        onStartShouldSetResponder={() => true}
        // A list the sheet is rendered in would count the touch as its own, and take a press away while the sheet's rolls.
        onTouchStart={(event) => event.stopPropagation()}
        pointerEvents="box-none"
        style={StyleSheet.absoluteFill}
      >
        <BottomSheet
          // Material's own would be gray beside the app's violet. On iOS the sheet is glass, unless grouped.
          backgroundStyle={grouped || Platform.OS === 'android' ? { backgroundColor: surface } : undefined}
          enablePanDownToClose
          index={-1}
          // There a list runs on below the system's bar and keeps its own room. Android's sheet keeps clear of the bar and
          // the keyboard, and can only give up both.
          modifiers={Platform.OS === 'ios' ? (tall ? TO_THE_EDGE : low ? AT_THE_TOP : undefined) : undefined}
          onClose={closed}
          ref={sheet}
          snapPoints={tall ? TALL : undefined}
        >
          {/* What it holds starts anew each time. iOS would keep it while the sheet is closed. */}
          <View key={closings} style={tall ? styles.tall : styles.low}>
            {/* As the sheets over the map have it. */}
            <View style={styles.header}>
              <ThemedText accessibilityRole="header" numberOfLines={2} style={styles.title}>
                {title}
              </ThemedText>
              <RoundButton flat icon="close" label={m.common_close()} onPress={onClose} testID="closeSheet" />
            </View>
            {children}
          </View>
        </BottomSheet>
      </View>
    )
  )
}

const styles = StyleSheet.create({
  header: { alignItems: 'center', flexDirection: 'row', gap: 12, paddingBottom: 8, paddingHorizontal: 16 },
  low: WIDTH,
  tall: { flex: 1, ...WIDTH },
  title: { flex: 1, fontSize: 17, fontWeight: '600', lineHeight: 22 },
})
