import { VideoView, type VideoPlayer } from 'expo-video'
import { useState } from 'react'
import { StyleSheet } from 'react-native'

/** A player's picture, over the poster. It shows from its first frame on, or a black one would cover the poster. */
export function VideoFrame({ player }: { player: VideoPlayer }) {
  // A turned phone mounts it again on a player that is under way: no frame may be told again for a paused one.
  const [drawn, setDrawn] = useState(() => player.currentTime > 0)
  return (
    <VideoView
      // iOS would lay its text scanner's button over a paused frame.
      allowsVideoFrameAnalysis={false}
      contentFit="contain"
      nativeControls={false}
      onFirstFrameRender={() => setDrawn(true)}
      player={player}
      pointerEvents="none"
      style={[StyleSheet.absoluteFill, !drawn && styles.waiting]}
      // Android's default surface does not follow the zoom.
      surfaceType="textureView"
    />
  )
}

const styles = StyleSheet.create({ waiting: { opacity: 0 } })
