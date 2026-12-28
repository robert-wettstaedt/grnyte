import Animated from 'react-native-reanimated'
import { useLayoutMotion } from '../../ui/motion/useLayoutMotion'
import type { MediaFile } from '../files'
import { STRIP } from './measures'
import { MediaTile } from './MediaTile'

type Props = {
  /** The height for a strip inside a form. */
  compact?: boolean
  files: MediaFile[]
  onOpen: (file: MediaFile) => void
  /** The page's own room on each side: the strip runs to the screen's edges and starts there. */
  padding: { left: number; right: number }
}

/** The photos and videos of one place: a strip of tiles of one height, each with its own shape. */
export function MediaGrid({ compact = false, files, onOpen, padding }: Props) {
  const { fadeIn, fadeOut, spring } = useLayoutMotion()
  return (
    <Animated.FlatList
      contentContainerStyle={{ gap: STRIP.gap, paddingLeft: padding.left, paddingRight: padding.right }}
      data={files}
      horizontal
      itemLayoutAnimation={spring}
      keyExtractor={(file) => file.id}
      // Android would cut off a tile past the new, shorter end before it has faded.
      removeClippedSubviews={false}
      renderItem={({ item }) => (
        <Animated.View entering={fadeIn} exiting={fadeOut}>
          <MediaTile compact={compact} file={item} height={compact ? 104 : STRIP.height} onPress={() => onOpen(item)} />
        </Animated.View>
      )}
      showsHorizontalScrollIndicator={false}
      skipEnteringExitingAnimations
      style={{ flexGrow: 0 }}
    />
  )
}
