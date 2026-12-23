import { Stack } from 'expo-router'
import { useDraft } from '../../map/explore/filter/draft'
import { TagList } from '../../map/explore/filter/lists/TagList'
import { useFilterOptions } from '../../map/explore/filter/useFilterOptions'
import { m } from '../../paraglide/messages'

export default function MapFilterTagsRoute() {
  const { rest, setRest } = useDraft()
  return (
    <>
      <Stack.Screen options={{ title: m.filter_tags() }} />
      <TagList draft={rest} onChange={setRest} tags={useFilterOptions().tags} />
    </>
  )
}
