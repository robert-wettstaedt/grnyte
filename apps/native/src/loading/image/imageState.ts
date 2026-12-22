import type { ImageSourcePropType } from 'react-native'

type Key = number | string | undefined

/** Where an image stands: no file yet, fading in, or shown. `loaded` and `landed` name the image that got that far. */
export function imagePhase(key: Key, loaded: Key, landed: Key): 'fading' | 'landed' | 'waiting' {
  if (key == null || loaded !== key) return 'waiting'
  return landed === key ? 'landed' : 'fading'
}

/** Width over height from the stored size, 4:3 when the row holds none. */
export function imageRatio(width: null | number | undefined, height: null | number | undefined): number {
  return width && height ? width / height : 4 / 3
}

/** What tells one image from the next: its asset number or its address, never the headers sent with it. */
export function sourceKey(source: ImageSourcePropType | undefined): number | string | undefined {
  if (source == null || typeof source === 'number') return source
  return [source]
    .flat()
    .map((one) => one.uri)
    .join(' ')
}
