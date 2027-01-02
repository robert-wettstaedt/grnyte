import { useState } from 'react'
import { StyleSheet, View, type LayoutChangeEvent } from 'react-native'
import { GestureHandlerRootView } from 'react-native-gesture-handler'
import { PANEL_GAP } from '../../map/place/surface'
import type { Size } from '../../media/viewer/page/zoom'
import { useTheme } from '../../theme/useTheme'
import { layoutOf } from '../../ui/sheet/layout'
import { PanelBeside } from '../../ui/sheet/PanelBeside'
import { EditorTools, type EditorToolsProps, type Tools } from './EditorTools'
import { EditorStage, type EditorStageProps } from './stage/EditorStage'
import { ToolsBelow } from './ToolsBelow'

type Props = Omit<EditorStageProps, 'arrived' | 'box' | 'onArrived' | 'room'> &
  Omit<EditorToolsProps, 'drawable'> & {
    /** The lines are still on their way. */
    loading?: boolean
  }

/** A topo's photo that lines are drawn on, and the tools for the selected one. It fills its parent. */
export function TopoEditorView({ lines, loading = false, notice, readOnly = false, topo, ...rest }: Props) {
  const { editor, route } = rest
  const { surface } = useTheme()
  const [arrived, setArrived] = useState(false)
  const [window, setWindow] = useState<Size>()
  const tools = toolsFor(loading, readOnly, route != null)
  // Of the tools measured last: until what has just come is measured, the photo stays where it is.
  const [height, setHeight] = useState<number>()

  const stage = (box: Size, room: number) => (
    <EditorStage
      arrived={arrived}
      box={box}
      editor={editor}
      key={topo?.path}
      lines={lines}
      notice={notice}
      onArrived={setArrived}
      readOnly={readOnly || loading}
      room={room}
      topo={topo}
    />
  )
  const shown = <EditorTools {...rest} drawable={arrived} tools={tools} />
  return (
    <GestureHandlerRootView
      onLayout={({ nativeEvent: { layout } }: LayoutChangeEvent) =>
        setWindow({ height: layout.height, width: layout.width })
      }
      style={styles.page}
    >
      {window != null && layoutOf(window) === 'card' && (
        <PanelBeside above={(box) => stage(box, box.height)} narrow top={0} window={window}>
          {() => <View style={[styles.beside, { backgroundColor: surface }]}>{shown}</View>}
        </PanelBeside>
      )}
      {window != null && layoutOf(window) !== 'card' && (
        <>
          {height != null && stage(window, window.height - height)}
          <ToolsBelow
            grounded={tools === 'panel' || tools === 'readOnly'}
            key={tools}
            // The other half is the photo's.
            maxHeight={window.height / 2}
            onHeight={setHeight}
          >
            {shown}
          </ToolsBelow>
        </>
      )}
    </GestureHandlerRootView>
  )
}

function toolsFor(loading: boolean, readOnly: boolean, selected: boolean): Tools {
  if (loading) return 'loading'
  if (readOnly) return 'readOnly'
  return selected ? 'panel' : 'routes'
}

const styles = StyleSheet.create({
  // The panel's own ground is glass, which is grey over black.
  beside: { flex: 1, marginTop: -PANEL_GAP, paddingTop: PANEL_GAP },
  // As around every photo of the app, in both appearances.
  page: { backgroundColor: '#000', flex: 1 },
})
