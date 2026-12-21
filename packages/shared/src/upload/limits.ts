/** Per-image size cap enforced client-side before staging. */
export const MAX_IMAGE_SIZE = 50 * 1024 * 1024

/** Per-video size cap enforced client-side before the TUS upload starts. Bunny
 *  itself has no size limit: this is purely the accident/abuse knob, sized so
 *  the heaviest sane beta clip (2min 4K120 H.264 ≈ 1.6GB) still fits. */
export const MAX_VIDEO_SIZE = 2 * 1024 ** 3

/** Raster formats `finalizeImage` accepts (drives the picker's `accept` too). */
const IMAGE_EXTENSIONS = ['jpg', 'jpeg', 'png', 'webp', 'heic', 'heif'] as const

/** Lowercased file extension without the dot; `null` when there is none. */
export const extensionOf = (name: string): null | string => /\.([^./]+)$/.exec(name)?.[1].toLowerCase() ?? null

export const isImageFileName = (name: string): boolean =>
  (IMAGE_EXTENSIONS as readonly string[]).includes(extensionOf(name) ?? '')

/** Why an image may not be staged. Callers map these to copy; the rule itself lives here. */
export type ImageRejection = 'invalidType' | 'tooLarge'

/**
 * Why `file` may not be staged as an image, or `null` when it may. The single gate every
 * entry point shares (the drop zone and the topo editor), so a picker cannot start an upload
 * the staging bucket will refuse: it caps at 50MB and admits `image/*` only, and a rejection
 * there costs the whole body before it fails.
 */
export const imageRejection = (file: { name: string; size: number }): ImageRejection | null => {
  if (!isImageFileName(file.name)) {
    return 'invalidType'
  }
  return file.size > MAX_IMAGE_SIZE ? 'tooLarge' : null
}

/** Container formats routed to the video pipeline. Bunny transcodes almost
 *  anything, so the list only backstops files whose MIME type the browser
 *  reports as empty (mirrors the HEIC rescue for images). */
const VIDEO_EXTENSIONS = ['mp4', 'mov', 'm4v', 'webm'] as const

export const isVideoFile = (file: { name: string; type: string }): boolean =>
  file.type.startsWith('video/') || (VIDEO_EXTENSIONS as readonly string[]).includes(extensionOf(file.name) ?? '')

/** The staging bucket only admits image/* content types, but browsers often
 *  report an empty `File.type` for HEIC: this is the by-extension fallback. */
const IMAGE_MIME_TYPES: Record<string, string> = {
  heic: 'image/heic',
  heif: 'image/heif',
  jpeg: 'image/jpeg',
  jpg: 'image/jpeg',
  png: 'image/png',
  webp: 'image/webp',
}

export const imageMimeOf = (name: string): string | undefined => IMAGE_MIME_TYPES[extensionOf(name) ?? '']

export const isHeic = (name: string): boolean => ['heic', 'heif'].includes(extensionOf(name) ?? '')
