import { Fragment } from 'react'
import { Circle, G, Path, Text } from 'react-native-svg'
import type { DrawnLine } from './draw'

/** Under every stroke, so a line reads on pale rock. The drawing's own: it lies on a photo, not on a themed surface. */
export const CASING = '#0000008c'

/** One route's bracket, line, end marker and number. `dp` is a screen dp in the drawing's units. */
export function TopoLine({ dp, line, unit }: { dp: number; line: DrawnLine; unit: number }) {
  const { badge, bracket, color, d, marker } = line
  const stroke = { fill: 'none', strokeLinecap: 'round', strokeLinejoin: 'round' } as const
  return (
    <G>
      {[bracket, d, marker].map(
        (path, index) =>
          path !== '' && (
            <Fragment key={index}>
              <Path {...stroke} d={path} stroke={CASING} strokeWidth={6 * dp} />
              <Path {...stroke} d={path} stroke={color} strokeWidth={3 * dp} />
            </Fragment>
          ),
      )}
      {badge != null && (
        <>
          <Circle cx={badge.x} cy={badge.y} fill={color} r={badge.r} stroke={CASING} strokeWidth={3 * dp} />
          <Text
            fill={badge.textColor}
            fontSize={unit * 2}
            fontWeight="700"
            textAnchor="middle"
            x={badge.x}
            // The middle of the digits: `alignmentBaseline` differs between the systems.
            y={badge.y + unit * 0.7}
          >
            {badge.text}
          </Text>
        </>
      )}
    </G>
  )
}
