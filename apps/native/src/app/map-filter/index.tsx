import { isParsedFilterActive } from '@grnyte/shared/map/explore/filter'
import { router } from 'expo-router'
import { useDraft } from '../../map/explore/filter/draft'
import { withPart } from '../../map/explore/filter/edit'
import { FilterForm } from '../../map/explore/filter/FilterForm'
import { useFilterOptions } from '../../map/explore/filter/useFilterOptions'
import { useMatches } from '../../map/explore/match/useMatches'
import { NO_FILTER, useExplore } from '../../map/explore/state'
import { usePlacesOpen } from '../../map/place/places'
import { SheetBar } from '../../map/sheet/SheetBar'
import { m } from '../../paraglide/messages'

export default function MapFilterRoute() {
  const { closeSheet } = usePlacesOpen()
  const { filter, setFilter } = useExplore()
  const { latest, range, rest, setRange, setRest } = useDraft()
  const { matches, synced } = useMatches(rest)
  const draft = withPart(rest, range)
  const apply = (next: typeof filter) => {
    closeSheet()
    // Not in a transition: this sheet, opened again, and the filter button must have it before the map does.
    setFilter(next)
  }
  return (
    <>
      <SheetBar
        actions={[
          {
            disabled: !isParsedFilterActive(filter) && !isParsedFilterActive(draft),
            label: m.common_reset(),
            onPress: () => apply(NO_FILTER),
          },
          { label: m.common_apply(), onPress: () => apply(latest()), primary: true },
        ]}
        onClose={closeSheet}
        title={m.common_filter()}
      />
      <FilterForm
        draft={rest}
        onChange={setRest}
        onClimbers={() => router.push('/map-filter/climbers')}
        onRange={setRange}
        onTags={() => router.push('/map-filter/tags')}
        options={useFilterOptions()}
        range={range}
        totals={synced ? matches?.totals : undefined}
      />
    </>
  )
}
