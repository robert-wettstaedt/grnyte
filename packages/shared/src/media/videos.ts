/** Which branch a surface draws for a video. */
export type VideoState = 'media' | 'preparing' | 'unavailable'

/** One delayed retry of a missing preview or poster, long enough for the host to have generated the derivatives. */
export const DERIVATIVE_RETRY_MS = 60_000

/** How often to look whether a pending video plays. Slow, because in the healthy case none is pending. */
export const PROBE_INTERVAL_MS = 30_000

export type StreamFile = 'playlist.m3u8' | 'preview.webp' | 'thumbnail.jpg'

/** An address at the video host. Every one is authorised by `Referer`: a request without it answers 403. */
export const streamUrl = (host: string, guid: string, file: StreamFile) => `https://${host}/${guid}/${file}`

/**
 * An observation of a playable video only ever promotes. An absent readiness reads as playable: the file's row
 * is there milliseconds before its video's.
 */
export function videoState(readiness: null | string | undefined, observedReady: boolean): VideoState {
  if (observedReady) return 'media'
  if (readiness === 'pending') return 'preparing'
  return readiness === 'failed' ? 'unavailable' : 'media'
}

/**
 * The host to credit a clip to ("youtube.com"), or `undefined` when the stored value is not an
 * http(s) URL. Legacy rows predate the `z.url()` validation and hold free text, so every screen
 * that shows a source has to cope with one.
 */
export const sourceHost = (source: string | undefined): string | undefined => {
  if (!source) {
    return undefined
  }
  try {
    const url = new URL(source)
    // Only a scheme a browser can follow, because whatever this names becomes an href. A
    // `javascript:` value parses as a URL and can even carry a plausible hostname
    // (`javascript://example.com/%0aalert(1)`), so crediting whatever parsed would put a
    // script-scheme link behind a host that reads like a video site.
    return url.protocol === 'http:' || url.protocol === 'https:' ? url.hostname : undefined
  } catch {
    return undefined
  }
}
