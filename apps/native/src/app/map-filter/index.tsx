import { isParsedFilterActive } from '@grnyte/shared/map/explore/filter'
import { router } from 'expo-router'
import { startTransition } from 'react'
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
  const { latestRange, range, rest, setRange, setRest } = useDraft()
  const { matches, synced } = useMatches(rest)
  const draft = withPart(rest, range)
  const apply = (next: typeof filter) => {
    closeSheet()
    // After the sheet starts to close: a large region takes a second to draw.
    startTransition(() => setFilter(next))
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
          { label: m.common_apply(), onPress: () => apply(withPart(rest, latestRange())), primary: true },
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
