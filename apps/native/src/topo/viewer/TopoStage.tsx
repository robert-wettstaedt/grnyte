import { useState } from 'react'
import Animated, { type FadeIn } from 'react-native-reanimated'
import { Photo } from '../../media/viewer/page/Photo'
import { ZoomView } from '../../media/viewer/page/ZoomView'
import { m } from '../../paraglide/messages'
import { stageOf, type LineInput, type Size } from '../drawing/draw'
import { tappedAt } from '../drawing/hit'
import { TopoDrawing } from '../drawing/TopoDrawing'

type Props = {
  /** How it comes in after another topo. */
  arriving?: FadeIn
  box: Size
  lines: LineInput[]
  /** The shape the photo told when it loaded. */
  loaded: number | undefined
  marked: number | undefined
  onLoaded: (aspect: number) => void
  onMark: (line: number | undefined) => void
  /** The part of the box that shows above a sheet. */
  seen?: Size
  topo: { height: number | undefined; path: string; width: number | undefined }
}

/** How much finer the lines are drawn once the photo is enlarged. More costs memory: the drawing is a picture. */
const DETAIL = 2

/** The photo with its lines in `box`, zoomed by pinch and double tap. A tap marks the line it lands on. */
export function TopoStage({ arriving, box, lines, loaded, marked, onLoaded, onMark, seen, topo }: Props) {
  const [zoomed, setZoomed] = useState(false)
  const [enlarged, setEnlarged] = useState(false)
  const { aspect, drawing, painted, pixels, shrunk } = stageOf(topo, loaded, lines, box, seen)
  return (
    // One image to a screen reader, which marks a line through its row in the list.
    <Animated.View
      accessibilityLabel={m.topos_alt()}
      accessibilityRole="image"
      accessible
      entering={arriving}
      testID="topoStage"
    >
      <ZoomView
        aspect={aspect}
        box={box}
        frame={seen}
        onEnlarged={() => setEnlarged(true)}
        onTap={(point, scale) =>
          onMark(
            // A finger reaches as far on the screen as at fit.
            tappedAt(drawing, point, scale * shrunk, marked),
          )
        }
        onZoomed={(next) => {
          if (!next) setEnlarged(false)
          setZoomed(next)
        }}
        shrunk={shrunk}
        spills
        zoomable
        zoomed={zoomed}
      >
        <TopoDrawing box={box} detail={zoomed && enlarged ? DETAIL : 1} drawing={painted} marked={marked}>
          <Photo
            aspect={aspect}
            box={box}
            onAspect={onLoaded}
            onTried={() => undefined}
            original={zoomed && enlarged}
            path={topo.path}
            pixels={pixels}
          />
        </TopoDrawing>
      </ZoomView>
    </Animated.View>
  )
}
