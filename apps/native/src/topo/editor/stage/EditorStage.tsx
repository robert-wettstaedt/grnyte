import { insertSpots, sharedHolds } from '@grnyte/shared/topo/editor/marks'
import type { TopoEditor } from '@grnyte/shared/topo/editor/session'
import { useEffect, useState } from 'react'
import { StyleSheet, View } from 'react-native'
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated'
import { useReducedMotion } from '../../../loading/reducedMotion'
import type { Size } from '../../../media/viewer/page/zoom'
import { ZoomView } from '../../../media/viewer/page/ZoomView'
import { m } from '../../../paraglide/messages'
import { ROW_SPRING, useLayoutMotion } from '../../../ui/motion/useLayoutMotion'
import { moved } from '../../../ui/sheet/heights'
import { DETAIL, spaceOf, stageOf, type LineInput } from '../../drawing/draw'
import { lineAt } from '../../drawing/hit'
import { TopoDrawing } from '../../drawing/TopoDrawing'
import { kindOn } from '../panel/kinds'
import { EditorNotice } from './EditorNotice'
import { EditorPhoto } from './EditorPhoto'
import { Handles } from './Handles'
import { Magnifier } from './magnifier/Magnifier'
import { NOTHING, targetsOf } from './touch/targets'
import { useEditGesture } from './touch/useEditGesture'
import { useStrokes } from './touch/useStrokes'
import { useZoom } from './zoom/useZoom'
import { ZoomReset } from './zoom/ZoomReset'

export type EditorStageProps = {
  /** There is a photo to draw on, as `onArrived` told. */
  arrived: boolean
  /** Laid out for all of this. */
  box: Size
  editor: TopoEditor
  /** Every line on the photo by its route, the other version of one dashed and with a negative id. */
  lines: LineInput[]
  notice?: string
  onArrived: (arrived: boolean) => void
  /** Nothing can be changed: a line is in the old format, or the lines are still read. */
  readOnly?: boolean
  /** How much of the box's height is left above the tools. */
  room: number
  /** Nothing while it is read. */
  topo: undefined | { height: number | undefined; path: string; width: number | undefined }
}

/** As in the PWA: a point at the photo's edge is then away from the screen's. */
const SMALLEST = 0.5
/** One for all renders, so that nothing counts it as new. */
const NONE: never[] = []

/** The photo with its lines, which a finger draws on. Keyed by the photo's path. */
// fallow-ignore-next-line complexity -- CRAP only: no component runner; its rules are tested in touch/, drawn by its stories
export function EditorStage({
  arrived,
  box,
  editor,
  lines,
  notice,
  onArrived,
  readOnly = false,
  room,
  topo,
}: EditorStageProps) {
  const still = useReducedMotion()
  const { fadeIn, fadeOut, spring } = useLayoutMotion()
  const zoom = useZoom()
  const [told, setTold] = useState<number>()
  const [there, setThere] = useState(false)
  const [above, setAbove] = useState(0)
  const top = notice == null ? 0 : above

  // Laid out once and moved from there, as above the viewer's sheet: a new layout would make the photo jump.
  const left = { height: Math.max(0, room - top), width: box.width }
  const space = spaceOf(topo ?? {}, told)
  const fit = moved(box, left.height, space && space.width / space.height)
  const shrunk = fit.scale || 1
  const seen = { height: left.height / shrunk, width: left.width / shrunk }
  const { aspect, drawing, painted, pixels } = stageOf(topo ?? {}, told, lines, box, seen)
  const drawn = drawing?.drawn ?? box
  // Only the small photo of a topo without a stored size: there, but of no known shape.
  const drawable = there && drawing != null
  useEffect(() => onArrived(drawable), [drawable, onArrived])

  const scale = useSharedValue(fit.scale)
  const down = useSharedValue(fit.translateY + top)
  const to = fit.translateY + top
  useEffect(() => {
    scale.set(still ? fit.scale : withSpring(fit.scale, ROW_SPRING))
    down.set(still ? to : withSpring(to, ROW_SPRING))
  }, [down, fit.scale, scale, still, to])
  const placed = useAnimatedStyle(() => ({ transform: [{ translateY: down.get() }, { scale: scale.get() }] }))

  const draws = arrived && !readOnly && drawing != null
  const placing = draws && kindOn(editor) != null
  const points = draws ? (editor.currentLine?.points ?? NONE) : NONE
  const spots = placing ? NONE : insertSpots(points)
  const targets = useSharedValue(NOTHING)
  const selected = editor.selectedRouteFk
  // Looked up in here: outside, the compiler no longer keeps the drawing, and every finger move would build it anew.
  useEffect(() => {
    const line = drawing?.lines.find(({ id }) => id === selected)
    targets.set(drawing == null ? NOTHING : targetsOf(drawing, line, points, spots, placing))
  }, [drawing, placing, points, selected, spots, targets])

  const { aiming, ...strokes } = useStrokes(editor, drawn)
  const hold = useEditGesture({
    ...strokes,
    box,
    enabled: draws,
    placing,
    shrunk,
    targets,
    zoom: zoom.values,
    zoomed: zoom.zoomed,
  })

  return (
    <View style={[box, styles.stage]}>
      {/* One image to a screen reader: a line is chosen in the list, and its tools are buttons. */}
      <Animated.View
        accessibilityLabel={m.topos_alt()}
        accessibilityRole="image"
        accessible={there}
        style={[box, placed]}
        testID="topoEditorStage"
      >
        <ZoomView
          aspect={aspect}
          box={box}
          frame={seen}
          hold={hold}
          onEnlarged={zoom.onEnlarged}
          onTap={(point, zoomedBy) => {
            if (!draws || placing) return
            const next = lineAt(drawing, point, zoomedBy * shrunk)
            if (next !== editor.selectedRouteFk) editor.selectRoute(next)
          }}
          onZoomed={zoom.onZoomed}
          shrunk={shrunk}
          smallest={SMALLEST}
          spills
          zoom={zoom.values}
          zoomable={there}
          zoomed={zoom.zoomed}
        >
          <TopoDrawing
            apart
            box={box}
            detail={zoom.enlarged ? DETAIL : 1}
            drawing={painted}
            marked={editor.selectedRouteFk}
            over={
              painted != null &&
              draws && (
                <Handles
                  // Its ring is sized by the zoom alone: what is painted already has the stage's scale.
                  aiming={aiming && { ...aiming, scale: aiming.scale / shrunk }}
                  drawing={painted}
                  points={points}
                  selected={editor.selectedPointId}
                  shared={sharedHolds(lines.filter(({ ghost }) => !ghost))}
                  spots={spots}
                />
              )
            }
          >
            <EditorPhoto
              aspect={aspect}
              box={box}
              onArrived={setThere}
              onAspect={setTold}
              original={zoom.enlarged}
              path={topo?.path}
              pixels={pixels}
            />
          </TopoDrawing>
        </ZoomView>
      </Animated.View>
      {/* Outside of what is moved and zoomed, so they keep their size. */}
      <Animated.View layout={spring} pointerEvents="box-none" style={[styles.over, left, { top }]}>
        {arrived && topo != null && (
          <Magnifier
            at={
              aiming && {
                finger: { x: aiming.finger.x * shrunk, y: aiming.finger.y * shrunk },
                focus: aiming.focus,
                scale: aiming.scale,
              }
            }
            drawn={drawn}
            path={topo.path}
            room={left}
          />
        )}
        <ZoomReset onPress={zoom.toFit} scale={zoom.values.scale} />
      </Animated.View>
      {notice != null && (
        <Animated.View
          entering={fadeIn}
          exiting={fadeOut}
          onLayout={({ nativeEvent }) => setAbove(nativeEvent.layout.height)}
          style={styles.notice}
        >
          <EditorNotice text={notice} />
        </Animated.View>
      )}
    </View>
  )
}

const styles = StyleSheet.create({
  notice: { left: 0, position: 'absolute', right: 0, top: 0 },
  over: { left: 0, position: 'absolute' },
  // An enlarged photo ends at the stage, not over what stands beside it.
  stage: { overflow: 'hidden' },
})
