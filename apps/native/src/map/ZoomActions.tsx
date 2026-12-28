import { View } from 'react-native'
import { m } from '../paraglide/messages'

interface Props {
  /** Points at the bottom that something covers. */
  bottom: number
  /** A double-tap picks what lies in the map's middle. Without it a double-tap goes to the map, beside the middle. */
  onPick?: () => void
  onZoom: (levels: -1 | 1) => void
  /** Points at the top that something covers: a screen reader would find this instead of what lies there. */
  top: number
}

/** The map as a screen reader meets it: named, and zoomed by a swipe up or down, which pinching cannot replace. */
export function ZoomActions({ bottom, onPick, onZoom, top }: Props) {
  return (
    <View
      accessibilityActions={[
        { label: m.map_zoomIn(), name: 'increment' },
        { label: m.map_zoomOut(), name: 'decrement' },
        ...(onPick == null ? [] : [{ name: 'activate' }]),
      ]}
      accessibilityLabel={m.map_label()}
      accessibilityRole="adjustable"
      accessible
      onAccessibilityAction={({ nativeEvent: { actionName } }) => {
        if (actionName === 'activate') return onPick?.()
        onZoom(actionName === 'increment' ? 1 : -1)
      }}
      style={{ bottom, left: 0, pointerEvents: 'none', position: 'absolute', right: 0, top }}
      testID="mapActions"
    />
  )
}
