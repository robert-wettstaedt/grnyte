import { stepAfterPick } from '@grnyte/shared/entities/device/mergeFields'
import { usePowerSync } from '@powersync/react'
import { useRouter } from 'expo-router'
import { useRef, useState } from 'react'
import { View } from 'react-native'
import { FormBar } from '../../forms/actions/FormBar'
import { useStillOpen } from '../../forms/useStillOpen'
import { LoadingScreen } from '../../loading/screen/LoadingScreen'
import { m } from '../../paraglide/messages'
import { getLocale } from '../../paraglide/runtime'
import type { PickerItem } from '../../picker/item'
import { PlacePicker } from '../../picker/PlacePicker'
import { useRegionPlaces } from '../../picker/region/useRegionPlaces'
import { useGroupColors } from '../../ui/group'
import { ContentNotice } from '../../ui/notice/ContentNotice'
import { readNotice } from '../../ui/notice/readNotice'
import { toaster } from '../../ui/toast/toaster'
import { readPair } from '../data/side'
import { useMerging } from '../MergeContext'
import { candidates, uuidOf } from '../pick/candidates'
import { useRegionRoutes } from '../pick/useRegionRoutes'

const NEARBY = { areas: m.merges_siblingsAreas, blocks: m.merges_siblingsBlocks, routes: m.merges_siblingsRoutes }
/** A read from the device takes no time worth showing. */
const SHOWN_AFTER_MS = 300

/** The form's first page: which one stays. */
// fallow-ignore-next-line complexity -- CRAP only: no component runner; who is listed has tests, checked on devices
export function PickStep() {
  const { busy, cancel, gone, kind, path, pick, source } = useMerging()
  const db = usePowerSync()
  const router = useRouter()
  const isOpen = useStillOpen()
  const { page } = useGroupColors()
  const [query, setQuery] = useState('')
  const [waiting, setWaiting] = useState(false)
  const reading = useRef(false)
  const places = useRegionPlaces(source.regionFk)
  const ofRoutes = useRegionRoutes(kind === 'routes' ? source.regionFk : 0, places.places)
  const reads = kind === 'routes' ? [places, ofRoutes] : [places]
  const region = { kind, places: places.places, routes: ofRoutes.routes, source }
  const settled = reads.every((read) => read.settled) && !waiting
  const shown = settled ? candidates(region, query, getLocale()) : { items: [], pinned: [] }

  // fallow-ignore-next-line complexity -- CRAP only: no component runner; what it reads has tests, checked on devices
  const choose = async ({ id }: PickerItem) => {
    const survivor = uuidOf(region, id)
    // During a save the source has left the device already.
    if (survivor == null || reading.current || busy) return
    reading.current = true
    const timer = setTimeout(() => setWaiting(true), SHOWN_AFTER_MS)
    try {
      const pair = await readPair(db, kind, { source: source.uuid, survivor })
      if (!isOpen()) return
      if (pair.source == null) return gone('source')
      if (pair.survivor == null) return gone('survivor')
      const asked = pick({ source: pair.source, survivor: pair.survivor })
      const next = stepAfterPick(asked)
      router.navigate(`${path}/${next === 'fields' ? 'keep' : 'confirm'}`)
    } catch (cause) {
      console.error('[merge] sides unread', cause)
      toaster.create({ title: m.error_generic_title(), type: 'error' })
    } finally {
      clearTimeout(timer)
      setWaiting(false)
      reading.current = false
    }
  }

  return (
    <LoadingScreen>
      <FormBar onCancel={cancel} title={m.merges_mergeInto()} />
      <View style={{ backgroundColor: page, flex: 1 }}>
        {reads.some(({ failed }) => failed) ? (
          <ContentNotice
            announce
            {...readNotice('failed', () => reads.forEach(({ failed, retry }) => failed && retry()))}
          />
        ) : (
          <PlacePicker
            {...shown}
            emptyLabel={m.merges_searchHint()}
            intro={m.merges_pickIntro({ name: source.name })}
            onPick={(item) => void choose(item)}
            onSearch={setQuery}
            pinnedLabel={NEARBY[kind]()}
            placeholder={m.merges_search()}
            query={query}
            settled={settled}
          />
        )}
      </View>
    </LoadingScreen>
  )
}
