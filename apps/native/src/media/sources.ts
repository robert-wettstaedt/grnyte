import { imageSrc, type DerivativeSize } from '@grnyte/shared/media/images'
import { streamUrl, type StreamFile } from '@grnyte/shared/media/videos'

export interface Source {
  cacheKey?: string
  headers?: Record<string, string>
  uri: string
}

export interface Sources {
  /** The `size` derivative, or the original without one. */
  photo: (path: string, size?: DerivativeSize) => Source
  video: (guid: string, file: StreamFile) => Source
}

/**
 * What an image is loaded from. The account is in every cache key, so an image that outlives a failed clear is
 * never shown to the next one, and the token is in none, so a renewed one still finds what is stored.
 */
export function createSources({
  account,
  apiOrigin,
  streamHost,
  token,
}: {
  account: string
  apiOrigin: string
  streamHost: string
  token: string | undefined
}): Sources {
  return {
    photo: (path, size) => {
      const src = imageSrc(path, size)
      return {
        cacheKey: `${account}:${src}`,
        headers: token == null ? undefined : { Authorization: `Bearer ${token}` },
        uri: `${apiOrigin}${src}`,
      }
    },
    video: (guid, file) => ({
      cacheKey: `${account}:${guid}/${file}`,
      headers: { Referer: `${apiOrigin}/` },
      uri: streamUrl(streamHost, guid, file),
    }),
  }
}
