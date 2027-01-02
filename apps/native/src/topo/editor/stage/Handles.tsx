import type { InsertSpot } from '@grnyte/shared/topo/editor/marks'
import type { TopoPoint } from '@grnyte/shared/topo/path'
import { Circle, G, Path } from 'react-native-svg'
import { POINT_COLORS } from '../../../theme/roles'
import type { Drawing } from '../../drawing/draw'
import type { Aiming } from './touch/useStrokes'

/** Around a hold that a point snaps to, in dp on the screen: it shows from under a finger. */
const SNAP_RING = 28
const EDGE = '#00000099'

type Props = {
  aiming: Aiming | undefined
  drawing: Drawing
  /** The points of the selected line. */
  points: readonly TopoPoint[]
  selected: string | undefined
  /** Holds that lines share. */
  shared: readonly { x: number; y: number }[]
  /** Where a + stands. */
  spots: readonly InsertSpot[]
}

/** What is taken hold of on the photo, over its lines. Everything lies at a share of the photo. */
export function Handles({ aiming, drawing, points, selected, shared, spots }: Props) {
  const { dp, space, unit } = drawing
  const at = ({ x, y }: { x: number; y: number }) => ({ cx: x * space.width, cy: y * space.height })
  const ring = { fill: 'none', stroke: POINT_COLORS.start, strokeWidth: 3 * dp }
  const dot = { r: unit * 1.6, stroke: EDGE, strokeWidth: 3 * dp }
  return (
    <>
      {shared.map((hold) => (
        <Circle {...at(hold)} {...ring} key={`${hold.x},${hold.y}`} r={unit * 2} strokeDasharray={[4 * dp, 3 * dp]} />
      ))}
      {aiming?.ring != null && (
        <>
          <Circle {...at(aiming.ring)} fill="none" r={snapRing(aiming, dp)} stroke={EDGE} strokeWidth={7 * dp} />
          <Circle {...at(aiming.ring)} {...ring} r={snapRing(aiming, dp)} />
        </>
      )}
      {aiming?.adds && <Circle {...at(aiming.focus)} {...dot} fill={POINT_COLORS.start} opacity={0.7} />}
      {points.map((point) => (
        <G key={point.id}>
          {point.id === selected && (
            <>
              <Circle {...at(point)} fill="none" r={unit * 2.4} stroke={EDGE} strokeWidth={7 * dp} />
              <Circle {...at(point)} {...ring} r={unit * 2.4} />
            </>
          )}
          <Circle {...at(point)} {...dot} fill={POINT_COLORS[point.type]} />
        </G>
      ))}
      {spots.map((spot) => {
        const { cx, cy } = at(spot)
        const arm = unit * 0.7
        return (
          <G key={spot.afterId}>
            <Circle cx={cx} cy={cy} fill={EDGE} r={unit * 1.1} stroke={POINT_COLORS.middle} strokeWidth={2 * dp} />
            <Path
              d={`M${cx - arm},${cy} L${cx + arm},${cy} M${cx},${cy - arm} L${cx},${cy + arm}`}
              stroke={POINT_COLORS.middle}
              strokeWidth={2 * dp}
            />
          </G>
        )
      })}
    </>
  )
}

const snapRing = ({ scale }: Aiming, dp: number) => (SNAP_RING * dp) / scale
