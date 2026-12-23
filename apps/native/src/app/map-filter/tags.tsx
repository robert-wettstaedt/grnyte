import en from '@grnyte/shared/messages/en'
import { Stack } from 'expo-router'
import { useDraft } from '../../map/explore/filter/draft'
import { TagList } from '../../map/explore/filter/lists/TagList'
import { useFilterOptions } from '../../map/explore/filter/useFilterOptions'

export default function MapFilterTagsRoute() {
  const { rest, setRest } = useDraft()
  return (
    <>
      <Stack.Screen options={{ title: en.filter_tags }} />
      <TagList draft={rest} onChange={setRest} tags={useFilterOptions().tags} />
    </>
  )
}
