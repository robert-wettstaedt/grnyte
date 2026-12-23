import type { ReactElement } from 'react'
import { Image } from 'react-native'
import icon from '../../assets/icon.png'
import { MediaContext, type MediaAccess } from './access'
import type { MediaFile } from './files'

export const LOADED = { uri: Image.resolveAssetSource(icon)?.uri ?? '' }
export const FAILED = { uri: 'file:///missing.png' }

/** A path or video id that says "fail" does not load. */
const sources = (online: boolean): MediaAccess => ({
  attempt: 'story',
  online,
  photo: (path) => (path.includes('fail') ? FAILED : LOADED),
  // No playlist answers, or a preparing video would be seen to play.
  video: (guid, file) => (guid.includes('fail') || file === 'playlist.m3u8' ? FAILED : LOADED),
})

export const withMedia = (Story: () => ReactElement) => (
  <MediaContext value={sources(true)}>
    <Story />
  </MediaContext>
)
export const withMediaOffline = (Story: () => ReactElement) => (
  <MediaContext value={sources(false)}>
    <Story />
  </MediaContext>
)

export const aFile = (file: Partial<MediaFile> = {}): MediaFile => ({
  aspect: 4 / 3,
  createdAt: Date.UTC(2026, 5, 14, 12),
  guid: undefined,
  id: 'photo',
  ofAscent: false,
  path: '/photo.jpg',
  pixels: 12_000_000,
  readiness: undefined,
  source: undefined,
  uploader: 'ada lovelace',
  ...file,
})

export const FILES = [
  aFile(),
  aFile({ aspect: 3 / 4, id: 'tall', ofAscent: true }),
  aFile({ aspect: undefined, guid: 'v', id: 'video', path: '', source: 'https://video.example/1' }),
  aFile({ id: 'fail', path: '/fail.jpg' }),
  aFile({ aspect: undefined, guid: 'p', id: 'preparing', path: '', readiness: 'pending' }),
  aFile({ aspect: undefined, guid: 'u', id: 'unavailable', path: '', readiness: 'failed' }),
]
