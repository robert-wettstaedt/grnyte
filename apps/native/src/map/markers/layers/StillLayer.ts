import { Layer } from '@maplibre/maplibre-react-native'
import { memo } from 'react'

/** MapLibre's layer, rendered only when something about it changed: the map has around 160, and each works out its whole
 *  style again on every render. */
export const StillLayer = memo(Layer, (before, after) => JSON.stringify(before) === JSON.stringify(after))
