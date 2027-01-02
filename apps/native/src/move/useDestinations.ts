import { useQuery } from '@powersync/react'
import { useState } from 'react'
import { useReader } from '../account/useReader'
import { getLocale } from '../paraglide/runtime'
import { keyOf, type Crumb } from '../picker/item'
import { useRegionPlaces } from '../picker/region/useRegionPlaces'
import { useBlockRoutes } from './device/useBlockRoutes'
import { firstLevel, itemsOf, pathOf, placeBy, targetOf, type Moving } from './rules'

/** The level that is open or the search, its rows, and where a press of the button would move it. */
// fallow-ignore-next-line complexity -- CRAP only: no component runner; its rules have tests, its states checked on devices
export function useDestinations(moving: Moving | undefined) {
  const { access } = useReader()
  const regionFk = moving?.regionFk ?? 0
  const region = useQuery<{ name: string }>('select name from regions where nid = ?', [regionFk]).data[0]?.name ?? ''
  const { failed, places, retry, settled } = useRegionPlaces(regionFk)
  /** The level a press chose: until then it follows `firstLevel`. */
  const [level, setLevel] = useState<string>()
  const [query, setQuery] = useState('')
  const at = moving && placeBy(places, level ?? firstLevel(moving, places) ?? '')
  const block = useBlockRoutes(at?.kind === 'block' ? at.id : undefined)

  const inBlock = at?.kind === 'block' && query.trim() === ''
  const whole = moving != null && (inBlock ? block.settled : settled)
  const broken = failed || block.failed
  const placesShown = moving && !inBlock ? itemsOf({ access, at, moving, places }, query, getLocale()) : []
  return {
    broken,
    items: inBlock ? block.items : placesShown,
    open: (place: Pick<Crumb, 'id' | 'kind'>) => {
      setLevel(keyOf(place))
      setQuery('')
    },
    path: pathOf(region, at),
    query,
    retry: block.failed ? block.retry : retry,
    search: setQuery,
    // A search without a match has nothing to open first.
    target:
      whole && !broken && (inBlock || placesShown.length > 0 || query.trim() === '')
        ? targetOf({ access, at, moving }, query, region)
        : undefined,
    whole,
  }
}
