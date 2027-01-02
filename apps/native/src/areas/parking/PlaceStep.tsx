import { useLocalSearchParams, usePathname } from 'expo-router'
import { EditNotice } from '../../forms/row/EditNotice'
import { FormNotice } from '../../forms/row/FormNotice'
import { SpotPage } from '../../map/picker/SpotPage'
import { m } from '../../paraglide/messages'
import { useParkingForm } from './parkingForm'

/** The first page: where the parking spot is. "Next" goes on to its path. */
export function PlaceStep() {
  const { id } = useLocalSearchParams<{ id: string }>()
  const { areaId, busy, cancel, moved, onMoved, onPlaced, sectorless, spot, state } = useParkingForm()
  // Under the path's page the spot is picked: a map that followed the reader on would move it.
  const still = usePathname().endsWith('/path')
  const bar = { onCancel: cancel, title: m.parking_stepPlace() }
  if (state === 'denied' && sectorless)
    return (
      <FormNotice
        {...bar}
        description={m.areas_parkingNeedsSectorBody()}
        heading={m.areas_parkingNeedsSectorTitle()}
        icon="map-pin-x"
      />
    )
  if (state !== 'ready') return <EditNotice {...bar} missing={m.areas_notFound()} state={state} />
  return (
    <SpotPage
      {...bar}
      action={{ label: m.common_next(), saves: false }}
      areaId={areaId}
      at={spot}
      base={`/areas/${id}/parking/edit`}
      busy={busy}
      moved={moved}
      onDone={onPlaced}
      onMoved={onMoved}
      still={still}
    />
  )
}
