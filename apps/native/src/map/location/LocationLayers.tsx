import type { ExpressionSpecification } from '@maplibre/maplibre-gl-style-spec'
import { GeoJSONSource, Images, Layer } from '@maplibre/maplibre-react-native'
import { useState } from 'react'
import { POSITION_LAYER } from '../markers/layers/stack'
import { filterOf } from '../markers/layout/bands'
import { POSITION } from '../style'
import { coneImage } from './coneImage'
import { positionFeatures, type Position } from './features'

const CONE = 'position-cone'
/** Blue, and grey once the position is old. */
const COLOUR: ExpressionSpecification = ['case', ['get', 'stale'], POSITION.stale, POSITION.dot]
/** The point of an exact position. */
const EXACT = [
  ['==', ['get', 'part'], 'point'],
  ['!', ['get', 'approximate']],
]

/** Where the reader is, above everything else on a `BaseMap`: how uncertain the fix is, where the screen points and
 *  the dot. Mounted without a position too: the marker layers go under its lowest layer. */
export function LocationLayers({ position }: { position?: Position }) {
  const [images] = useState(() => ({ [CONE]: coneImage() }))
  return (
    <>
      <Images images={images} />
      <GeoJSONSource data={positionFeatures(position)} id="position">
        <Layer
          filter={filterOf(['==', ['get', 'part'], 'circle'])}
          id={POSITION_LAYER}
          paint={{ 'fill-color': COLOUR, 'fill-opacity': 0.2 }}
          type="fill"
        />
        <Layer
          filter={filterOf(['==', ['get', 'part'], 'circle'])}
          id="position-edge"
          paint={{ 'line-color': COLOUR, 'line-opacity': 0.5, 'line-width': 1.5 }}
          type="line"
        />
        <Layer
          filter={filterOf(['all', ...EXACT, ['has', 'heading']])}
          id="position-heading"
          layout={{
            'icon-allow-overlap': true,
            'icon-ignore-placement': true,
            'icon-image': CONE,
            'icon-rotate': ['get', 'heading'],
            'icon-rotation-alignment': 'map',
          }}
          type="symbol"
        />
        <Layer
          filter={filterOf(['all', ...EXACT])}
          id="position-dot"
          paint={{
            'circle-color': COLOUR,
            // With its edge 20 points: it has to show on a marker too.
            'circle-radius': 7.5,
            'circle-stroke-color': POSITION.edge,
            'circle-stroke-width': 2.5,
          }}
          type="circle"
        />
      </GeoJSONSource>
    </>
  )
}
