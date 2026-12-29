import { useQuery } from '@powersync/react'
import { router, Stack, useIsFocused, useLocalSearchParams, useNavigation } from 'expo-router'
import { useEffect, useEffectEvent, useRef } from 'react'
import { toMediaFile, type FileRow } from '../../media/files'
import { viewerBar } from '../../media/viewer/bar/viewerBar'
import { MediaViewer } from '../../media/viewer/MediaViewer'
import { pagesOf, type PageParams } from '../../media/viewer/pages'

/** The viewer over the page that opened it. */
export default function Media() {
  const params = useLocalSearchParams<PageParams>()
  const { args, sql } = pagesOf(params)
  const { data, isLoading } = useQuery<FileRow>(sql, args)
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
  return (
    <MediaViewer
      bar={(file, shown) => <Stack.Screen options={viewerBar(file, shown, close)} />}
      files={data.map(toMediaFile)}
      onClose={close}
      start={params.id}
    />
  )
}
