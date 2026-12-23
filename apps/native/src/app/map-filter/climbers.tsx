import { Stack } from 'expo-router'
import { useState } from 'react'
import { useDraft } from '../../map/explore/filter/draft'
import { ClimberList } from '../../map/explore/filter/lists/ClimberList'
import { useFilterOptions } from '../../map/explore/filter/useFilterOptions'
import { ClimberSearch } from '../../map/explore/search/ClimberSearch'
import { m } from '../../paraglide/messages'

export default function MapFilterClimbersRoute() {
  const { rest, setRest } = useDraft()
  const { firstAscensionists, me } = useFilterOptions()
  const [search, setSearch] = useState('')
  return (
    <>
      <Stack.Screen options={{ title: m.filter_firstAscensionists() }} />
      {/* From the start, not once a long list has loaded: iOS leaves out a search that comes later. */}
      <ClimberSearch onSearch={setSearch} />
      <ClimberList climbers={firstAscensionists} draft={rest} me={me} onChange={setRest} search={search} />
    </>
  )
}
