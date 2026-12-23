import { DERIVATIVE_SIZES, IMAGE_ROUTE, type DerivativeSize } from '@grnyte/shared/media/images'

/**
 * Pre-generated webp derivatives: `<base>.<size>.webp` siblings stored next to
 * each original image and served for `?w=` requests (chosen over Nextcloud's
 * jpeg previews for visibly better quality at the same bytes, see #472).
 *
 * Pure module, no `$env`, so both the server-side image provider and the
 * migration/upload pipelines share one source of truth for sizes and naming.
 */

export const DERIVATIVE_QUALITY = 80

/** The Cache Storage name the service worker fills with derivatives, and sign-out deletes. */
export const IMAGE_CACHE = 'images'

/** Storage path of the derivative for `path`, e.g. `/topos/138.jpg` → `/topos/138.1024.webp`. */
export const derivativePath = (path: string, size: DerivativeSize): string =>
  `${path.replace(/\.[^./]+$/, '')}.${size}.webp`

/**
 * Every stored object an image `path` could have produced, for unwinding it from
 * storage on delete: the served original, each webp derivative sibling, and the
 * pristine `.orig.*` sibling a HEIC upload keeps. Nothing records that an upload
 * was HEIC (`finalizeImage` rewrites the extension to `jpg` before storing the
 * path, and `files` has no format column), so both candidates are listed and at
 * most one exists. Every entry here is a candidate rather than a certainty: the
 * provider's `remove` treats a 404 as done, which is what makes that safe.
 */
export const imageStoragePaths = (path: string): string[] => {
  const base = path.replace(/\.[^./]+$/, '')
  return [path, ...DERIVATIVE_SIZES.map((size) => derivativePath(path, size)), `${base}.orig.heic`, `${base}.orig.heif`]
}

/**
 * The derivative to serve for a requested display width: the smallest size that
 * still downscales (≥ requested), falling back to the largest available.
 */
export const pickDerivativeSize = (requestedWidth: number): DerivativeSize =>
  DERIVATIVE_SIZES.find((size) => size >= requestedWidth) ?? DERIVATIVE_SIZES.at(-1)!

/**
 * Whether `url` is a request for a generated derivative, i.e. what `imageSrc` builds with
 * a `size`. Built on the same {@link IMAGE_ROUTE} so the service worker's cache matcher cannot drift from the route
 * that serves them: it silently pointed at a path nothing served for months, and a matcher that
 * never fires looks exactly like one that always misses.
 */
export const isDerivativeRequest = (url: URL): boolean =>
  url.pathname.startsWith(IMAGE_ROUTE) && url.searchParams.has('w')

/** Whether `path` is an image we generate derivatives for (also skips existing derivatives). */
export const isDerivableImage = (path: string): boolean =>
  /\.(jpe?g|png|webp|gif)$/i.test(path) && !/\.\d+\.webp$/i.test(path) && !/\.orig\.[^./]+$/i.test(path)

/**
 * EXIF-oriented pixel size: what browsers display, and the coordinate space
 * topo paths were drawn against. Orientations 5–8 rotate by 90°, so the stored
 * width/height come back swapped. `null` when sharp couldn't read a size.
 */
export const orientedDimensions = (meta: {
  height?: number
  orientation?: number
  width?: number
}): null | { height: number; width: number } => {
  if (meta.width == null || meta.height == null) {
    return null
  }
  const swapped = meta.orientation != null && meta.orientation >= 5
  return swapped ? { height: meta.width, width: meta.height } : { height: meta.height, width: meta.width }
}
