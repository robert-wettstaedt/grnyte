import { useStatus } from '@powersync/react'
import { useEffect, useState } from 'react'
import Animated from 'react-native-reanimated'
import { useSafeAreaFrame, useSafeAreaInsets } from 'react-native-safe-area-context'
import { toMediaFile, type FileRow } from '../../../media/files'
import { openMedia } from '../../../media/open'
import { isOffline } from '../../../sync/read/offline'
import { useRead } from '../../../sync/read/useRead'
import { useSynced } from '../../../sync/read/useSynced'
import { columnInsets } from '../../../ui/column'
import { useLayoutMotion } from '../../../ui/motion/useLayoutMotion'
import { readNotice } from '../../../ui/notice/readNotice'
import { mediaState, ROUTE_FILES_SQL } from '../../data/routeMedia'
import { MediaSection } from './MediaSection'

type Props = {
  /** Told whether it is still open what stands here, once that is drawn. */
  onLoading: (loading: boolean) => void
  routeId: number
  /** Whether what stands above it has loaded: until then it moves at once. */
  settled: boolean
}

/** The photos and videos of a route and its ascents, live from the device. Nothing where there are none. */
// fallow-ignore-next-line complexity -- CRAP only: no component runner; its rules have tests, checked on devices
export function RouteMedia({ onLoading, routeId, settled }: Props) {
  const { fadeIn, fadeOut, spring } = useLayoutMotion()
  const { width } = useSafeAreaFrame()
  const clear = useSafeAreaInsets()
  const status = useStatus()
  const guidebook = useSynced('guidebook')
  const activity = useSynced('region_activity')
  const synced = guidebook && activity
  const [quiet, setQuiet] = useState(synced)
  const read = useRead<FileRow>(ROUTE_FILES_SQL, [routeId, routeId], synced)
  if (quiet && (read.answered || read.failed)) setQuiet(false)
  const state = mediaState({ ...read, count: read.data.length, offline: isOffline(status), quiet, synced })
  const loading = quiet || state === 'loading'
  useEffect(() => onLoading(loading), [loading, onLoading])
  if (state === 'hidden') return null
  const files = read.data.map(toMediaFile)
  return (
    // Moves with what opens above it, and not to where the first rows leave it.
    <Animated.View entering={fadeIn} exiting={fadeOut} layout={settled && state !== 'loading' ? spring : undefined}>
      <MediaSection
        files={files}
        insets={columnInsets(width, clear)}
        loading={state === 'loading'}
        note={state === 'failed' || state === 'notDownloaded' ? readNotice(state, read.retry) : undefined}
        onOpen={(file) => openMedia(file, files)}
      />
    </Animated.View>
  )
}
