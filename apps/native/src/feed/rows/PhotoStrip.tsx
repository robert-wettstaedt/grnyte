import { ScrollView, StyleSheet } from 'react-native'
import Animated from 'react-native-reanimated'
import type { MediaFile } from '../../media/files'
import { MediaTile } from '../../media/grid/MediaTile'
import { GROUP } from '../../ui/group'
import { useLayoutMotion } from '../../ui/motion/useLayoutMotion'

const HEIGHT = 150

/** An entry's photos and videos side by side, from the left edge of its box to the edge of the page. */
export function PhotoStrip({ files, onOpen }: { files: MediaFile[]; onOpen: (file: MediaFile) => void }) {
  const { spring } = useLayoutMotion()
  if (files.length === 0) return null
  return (
    <Animated.View layout={spring} style={styles.strip}>
      <ScrollView contentContainerStyle={styles.content} horizontal showsHorizontalScrollIndicator={false}>
        {files.map((file) => (
          <MediaTile file={file} height={HEIGHT} key={file.id} onPress={() => onOpen(file)} uncredited />
        ))}
      </ScrollView>
    </Animated.View>
  )
}

const styles = StyleSheet.create({
  content: { gap: 8, paddingHorizontal: GROUP.margin },
  strip: { marginHorizontal: -GROUP.margin },
})
