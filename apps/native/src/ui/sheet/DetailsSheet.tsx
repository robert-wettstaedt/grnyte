import { useState } from 'react'
import { View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import type { Size } from '../../media/viewer/page/zoom'
import { placed } from './layout'
import { PanelBeside } from './PanelBeside'
import { SheetOver, type SheetParts } from './SheetOver'

/**
 * Details that never lie over what they belong to: a sheet with four heights under it, which makes room as it comes up,
 * or a panel beside it where the window is wide or low and the picture shows larger that way. Fills its parent, below `top`: the top inset, or a header.
 */
export function DetailsSheet({ top, ...parts }: SheetParts & { top?: number }) {
  const inset = useSafeAreaInsets().top
  const [window, setWindow] = useState<Size>()
  const { below, surface } = placed(window, top, inset, parts.aspect)
  return (
    <View
      onLayout={({ nativeEvent: { layout } }) => setWindow({ height: layout.height, width: layout.width })}
      style={{ flex: 1, marginTop: inset }}
    >
      {window != null && surface === 'sheet' && (
        <View style={{ flex: 1, marginTop: below }}>
          {/* A turned phone lays it out again, at its middle height. */}
          <SheetOver
            {...parts}
            key={`${window.width}x${window.height}`}
            window={{ height: window.height - below, width: window.width }}
          />
        </View>
      )}
      {window != null && surface !== 'sheet' && (
        <PanelBeside {...parts} narrow={surface === 'card'} top={below} window={window} />
      )}
    </View>
  )
}
