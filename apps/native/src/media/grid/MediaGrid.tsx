import { FlatList } from 'react-native'
import type { MediaFile } from '../files'
import { MediaTile } from './MediaTile'

type Props = {
  /** The height for a strip inside a form. */
  compact?: boolean
  files: MediaFile[]
  onOpen: (file: MediaFile) => void
  /** The page's own side padding: the strip runs to the screen's edges and starts there. */
  padding?: number
}

/** The photos and videos of one place: a strip of tiles of one height, each with its own shape. */
export function MediaGrid({ compact = false, files, onOpen, padding = 0 }: Props) {
  return (
    <FlatList
      contentContainerStyle={{ gap: 8, paddingHorizontal: padding }}
      data={files}
      horizontal
      keyExtractor={(file) => file.id}
      renderItem={({ item }) => (
        <MediaTile compact={compact} file={item} height={compact ? 104 : 160} onPress={() => onOpen(item)} />
      )}
      showsHorizontalScrollIndicator={false}
      style={{ flexGrow: 0 }}
    />
  )
}
