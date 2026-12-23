import { useState } from 'react'
import { Image, Text } from 'react-native'
import type { Look } from '../look'
import { linkTarget, ORIGIN } from '../spans/links'

/** An image from the web, never wider than the text. Its words take its place when it does not load. */
// fallow-ignore-next-line complexity -- CRAP only: no component runner; drawn by the Images story
export function Picture({ alt, look, url }: { alt: string; look: Look; url: string }) {
  const [size, setSize] = useState<{ height: number; width: number }>()
  const [failed, setFailed] = useState(false)
  const target = linkTarget(url, ORIGIN)
  if (failed || target == null || !('url' in target) || !target.url.startsWith('http')) {
    return alt === '' ? null : <Text style={look.text}>{alt}</Text>
  }
  return (
    <Image
      accessibilityLabel={alt}
      accessibilityRole="image"
      accessible={alt !== ''}
      onError={() => setFailed(true)}
      onLoad={({ nativeEvent }) => setSize(nativeEvent.source)}
      source={{ uri: target.url }}
      style={
        size == null
          ? { backgroundColor: look.colors.surface, height: 160, width: '100%' }
          : { aspectRatio: size.width / size.height, maxWidth: '100%', width: size.width }
      }
    />
  )
}
