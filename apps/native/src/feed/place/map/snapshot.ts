import { StaticMapImageManager } from '@maplibre/maplibre-react-native'
import { baseStyle } from '../../../map/style'
import { retryCacheSize } from '../../../map/tiles/setup'

interface Options {
  dark: boolean
  height: number
  lat: number
  long: number
  width: number
  /** As MapLibre counts it. */
  zoom: number
}

/** A still picture of the base map around a place. */
export async function snapshot({ dark, height, lat, long, width, zoom }: Options) {
  // First, or the first tile it stores shrinks the cache to MapLibre's own size.
  await retryCacheSize()
  return StaticMapImageManager.createImage({
    center: [long, lat],
    height,
    mapStyle: baseStyle(dark),
    // Not a file: iOS writes it to the folder that is backed up, and nothing deletes it.
    output: 'base64',
    width,
    zoom,
  })
}
