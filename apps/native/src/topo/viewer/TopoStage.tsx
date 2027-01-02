import { useState } from 'react'
import { View } from 'react-native'
import { Photo } from '../../media/viewer/page/Photo'
import type { Size } from '../../media/viewer/page/zoom'
import { ZoomView } from '../../media/viewer/page/ZoomView'
import { m } from '../../paraglide/messages'
import { DETAIL, stageOf, type LineInput } from '../drawing/draw'
import { tappedAt } from '../drawing/hit'
import { TopoDrawing } from '../drawing/TopoDrawing'

type Props = {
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

/** The photo with its lines in `box`, zoomed by pinch and double tap. A tap marks the line it lands on. */
export function TopoStage({ box, lines, loaded, marked, onLoaded, onMark, seen, topo }: Props) {
  const [zoomed, setZoomed] = useState(false)
  const [enlarged, setEnlarged] = useState(false)
  const { aspect, drawing, painted, pixels, shrunk } = stageOf(topo, loaded, lines, box, seen)
  return (
    // One image to a screen reader, which marks a line through its row in the list.
    <View accessibilityLabel={m.topos_alt()} accessibilityRole="image" accessible testID="topoStage">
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
    </View>
  )
}
