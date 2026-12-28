import { useQuery } from '@powersync/react'
import { router } from 'expo-router'
import { Button, ScrollView, Text } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { FILE_SQL, toMediaFile, type FileRow } from '../../media/files'
import { MediaGrid } from '../../media/grid/MediaGrid'
import { openMedia } from '../../media/open'
import { m } from '../../paraglide/messages'
import { useTheme } from '../../theme/useTheme'

const PADDING = { left: 16, right: 16 }

/** Temporary: files of the account's regions, until a guidebook screen shows its own (#1274). */
export function MediaScreen() {
  const colors = useTheme()
  const insets = useSafeAreaInsets()
  const photos = useStrip('f.bunny_stream_fk is null')
  const videos = useStrip('f.bunny_stream_fk is not null')
  return (
    <ScrollView
      contentContainerStyle={{ gap: 16, paddingBottom: insets.bottom + 16, paddingTop: insets.top + 16 }}
      style={{ backgroundColor: colors.background }}
    >
      <Button onPress={() => router.back()} testID="back" title={m.common_back()} />
      {[photos, videos].map((strip) => (
        <MediaGrid
          files={strip}
          key={strip === photos ? 'photos' : 'videos'}
          onOpen={(file) => openMedia(file, strip)}
          padding={PADDING}
        />
      ))}
      <MediaGrid compact files={photos} onOpen={(file) => openMedia(file, photos)} padding={PADDING} />
      <Text style={{ color: colors.muted, paddingHorizontal: 16 }}>{`${photos.length} / ${videos.length}`}</Text>
    </ScrollView>
  )
}

const useStrip = (where: string) =>
  useQuery<FileRow>(`${FILE_SQL} where ${where} order by f.region_fk, f.created_at desc limit 20`).data.map(toMediaFile)
