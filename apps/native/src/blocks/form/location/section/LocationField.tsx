import { useState } from 'react'
import { BlockMap } from '../../../../feed/place/map/BlockMap'
import type { FieldConflicts } from '../../../../forms/conflict/choices'
import { ConflictField } from '../../../../forms/conflict/ConflictField'
import type { Edited, Spot } from '../../../../forms/edit/edited'
import { useCheck } from '../../../../forms/fields/check/useCheck'
import { FieldGroup } from '../../../../forms/fields/group/FieldGroup'
import { ToggleField } from '../../../../forms/fields/tapped/ToggleField'
import { m } from '../../../../paraglide/messages'
import { bothOf, saidOf } from './both/both'
import { BothMap } from './both/BothMap'
import { LocationPicture } from './LocationPicture'
import { LocationRow } from './LocationRow'

interface Props {
  at: null | Spot
  conflict?: FieldConflicts<Edited>['pin']
  /** The reader's units, for a distance. */
  imperial: boolean
  locating: boolean
  /** The groups above it move. */
  moves?: boolean
  onChange: (at: null | Spot) => void
  onLocate: () => void
  onPick: () => void
}

/** Where the block is: the ways to say so, or a still map of it with what can be changed. One field of several rows. */
// fallow-ignore-next-line complexity -- CRAP only: no component runner; its states have stories
export function LocationField({ at, conflict, imperial, locating, moves, onChange, onLocate, onPick }: Props) {
  const spot = JSON.stringify(at)
  // As text: two spots of the same place are the same.
  const { failed, note } = useCheck({
    empty: at == null,
    label: m.common_location(),
    name: 'pin',
    optional: true,
    value: spot,
  })
  // Not from the start: the groups of a form that opens would slide apart (`FieldGroup`).
  const [first] = useState(spot)
  const [changed, setChanged] = useState(false)
  if (!changed && spot !== first) setChanged(true)
  const both = at && conflict?.other && bothOf(at, conflict.other, conflict.choice)
  return (
    <FieldGroup moves={moves || conflict != null || changed}>
      {at == null && (
        <LocationRow
          busy={locating}
          icon="locate"
          key="locate"
          label={locating ? m.blocks_add_locating() : m.blocks_add_useCurrentLocation()}
          name="location-current"
          onPress={onLocate}
        />
      )}
      {at == null && (
        <LocationRow
          failed={failed}
          field="pin"
          icon="map-pin"
          key="choose"
          label={m.blocks_add_chooseOnMap()}
          name="location-map"
          note={note}
          onPress={onPick}
        />
      )}
      {at != null && (
        <LocationPicture key="picture" label={both ? saidOf(both, imperial) : m.blocks_add_locationSet()}>
          {both ? <BothMap {...both} /> : <BlockMap at={at} />}
        </LocationPicture>
      )}
      {at != null && (
        <LocationRow
          failed={failed}
          field="pin"
          icon="map-pin"
          key="adjust"
          label={m.common_adjust()}
          name="location-map"
          note={failed ? note : undefined}
          onPress={onPick}
        />
      )}
      {at != null && (
        <ToggleField
          hint={m.blocks_add_estimatedHint()}
          key="estimated"
          label={m.blocks_add_estimatedLabel()}
          name="estimated"
          onChange={(estimated) => onChange({ ...at, estimated })}
          value={at.estimated}
        />
      )}
      {at != null && (
        <LocationRow
          destructive
          icon="trash"
          key="remove"
          label={m.blocks_add_removeLocation()}
          name="location-remove"
          onPress={() => onChange(null)}
        />
      )}
      {conflict && <ConflictField key="conflict" label={m.common_location()} {...conflict.choice} />}
    </FieldGroup>
  )
}
