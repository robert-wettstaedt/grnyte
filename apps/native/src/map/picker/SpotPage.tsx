import { useRef } from 'react'
import { spotAt, type Spot } from '../../forms/edit/edited'
import { m } from '../../paraglide/messages'
import { toaster } from '../../ui/toast/toaster'
import type { MapHandle } from '../camera/view'
import { PickerPage } from './PickerPage'
import { startOf } from './start'

interface Props {
  /** What the checkmark or the word in the bar does with the spot. */
  action: { label: string; saves: boolean }
  /** The area whose surroundings the map starts on without a spot. Undefined while it is read. */
  areaId: number | undefined
  at: null | Spot
  /** The path of the page, whose `layers` and `credits` are its own. */
  base: string
  busy?: boolean
  moved: boolean
  /** Left out where the bar carries the way back. */
  onCancel?: () => void
  /** Done, with the spot that was picked, or nothing when the map was not moved. */
  onDone: (spot: Spot | undefined) => void
  /** A spot was picked: leaving would lose it. */
  onMoved: () => void
  /** The page lies under another one: its map stops following the reader. */
  still?: boolean
  title: string
}

/** The page to pick a spot on: a bar over the whole map. */
export function SpotPage({
  action,
  areaId,
  at,
  base,
  busy = false,
  moved,
  onCancel,
  onDone,
  onMoved,
  still,
  title,
}: Props) {
  const map = useRef<MapHandle>(null)

  // fallow-ignore-next-line complexity -- CRAP only: no component runner; checked on devices
  function done() {
    const centre = moved ? map.current?.view()?.center : undefined
    if (centre != null) return onDone(spotAt(centre[0], centre[1], at?.estimated ?? false))
    if (at != null) return onDone(undefined)
    toaster.create({ title: m.parking_mapHint(), type: 'info' })
  }

  return (
    <PickerPage
      bar={{ action: { busy, incomplete: at == null && !moved, onPress: done, ...action }, onCancel, title }}
      base={base}
      busy={busy}
      picker={{ onMoved }}
      ref={map}
      start={(read) => (areaId == null ? undefined : startOf({ ...read, areaId, pin: at }))}
      still={still}
    />
  )
}
