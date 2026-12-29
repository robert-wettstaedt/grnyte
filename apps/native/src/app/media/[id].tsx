import { useQuery } from '@powersync/react'
import { router, Stack, useIsFocused, useLocalSearchParams, useNavigation } from 'expo-router'
import { useEffect, useEffectEvent, useRef } from 'react'
import { FILE_SQL, toMediaFile, type FileRow } from '../../media/files'
import { viewerBar } from '../../media/viewer/bar/viewerBar'
import { MediaViewer } from '../../media/viewer/MediaViewer'

/** The viewer over the page that opened it. `siblings`: the ids it pages through, in order. */
export default function Media() {
  const { id, siblings = id } = useLocalSearchParams<{ id: string; siblings?: string }>()
  const ids = siblings.split(',')
  const { data, isLoading } = useQuery<FileRow>(`${FILE_SQL} where f.id in (select value from json_each(?))`, [
    JSON.stringify(ids),
  ])
  const navigation = useNavigation()
  const close = () => {
    // A second press on its way out would close the page underneath too.
    if (!navigation.isFocused()) return
    if (router.canGoBack()) router.back()
    else router.replace('/')
  }
  const focused = useIsFocused()
  const had = useRef(false)
  const none = data.length === 0
  const closeEmpty = useEffectEvent(close)
  // Its last file was deleted. On a cold start they are still on their way, so it waits for the first.
  useEffect(() => {
    if (!none) had.current = true
    else if (had.current && focused) closeEmpty()
  }, [focused, none])

  if (isLoading) return null
  const files = data.map(toMediaFile).sort((a, b) => ids.indexOf(a.id) - ids.indexOf(b.id))
  return (
    <MediaViewer
      bar={(file, shown) => <Stack.Screen options={viewerBar(file, shown, close)} />}
      files={files}
      onClose={close}
      start={id}
    />
  )
}
