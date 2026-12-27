import { StaticMapImageManager } from '@maplibre/maplibre-react-native'
import { baseStyle } from '../../../map/style'
import { retryCacheSize } from '../../../map/tiles/setup'

/** The web's 16, which counts smaller tiles. */
const ZOOM = 15

interface Options {
  dark: boolean
  height: number
  lat: number
  long: number
  width: number
}

/** A still picture of the base map around a place. */
export async function snapshot({ dark, height, lat, long, width }: Options) {
  // First, or the first tile it stores shrinks the cache to MapLibre's own size.
  await retryCacheSize()
  return StaticMapImageManager.createImage({
    center: [long, lat],
    height,
    mapStyle: baseStyle(dark),
    // Not a file: iOS writes it to the folder that is backed up, and nothing deletes it.
    output: 'base64',
    width,
    zoom: ZOOM,
  })
}
