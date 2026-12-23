import { DERIVATIVE_RETRY_MS } from '@grnyte/shared/media/videos'
import { useEffect, useState, type ReactNode } from 'react'
import { StyleSheet } from 'react-native'
import { useMedia } from '../access'
import { MediaImage } from './MediaImage'

type Props = {
  fit: 'contain' | 'cover'
  guid: string
  /** Shown while the host has no poster yet: the video itself may already play. */
  missing: ReactNode
  /** The video's shape, known once its poster is there. */
  onAspect: (aspect: number) => void
  /** Moves the preview over the poster, once that has given the shape. */
  preview?: boolean
}

/**
 * A video's picture. The still poster has the video's real shape; the moving preview comes on a 16:9 canvas with
 * bars, which a `cover` fit in a box of the poster's shape cuts off.
 */
export function VideoPoster({ fit, guid, missing, onAspect, preview = false }: Props) {
  const { video } = useMedia()
  const [poster, setPoster] = useState<'failed' | 'loaded'>()
  const [retried, setRetried] = useState(false)
  const failed = poster === 'failed'

  // Once: what is still not there a minute later is not coming.
  useEffect(() => {
    if (!failed || retried) return
    const timer = setTimeout(() => setRetried(true), DERIVATIVE_RETRY_MS)
    return () => clearTimeout(timer)
  }, [failed, retried])

  return (
    <>
      {failed && missing}
      <MediaImage
        fit={fit}
        key={`${retried}`}
        onFailed={() => setPoster('failed')}
        onLoaded={(aspect) => {
          setPoster('loaded')
          onAspect(aspect)
        }}
        source={video(guid, 'thumbnail.jpg')}
        style={StyleSheet.absoluteFill}
      />
      {preview && poster === 'loaded' && (
        <MediaImage fit={fit} source={video(guid, 'preview.webp')} style={StyleSheet.absoluteFill} />
      )}
    </>
  )
}
