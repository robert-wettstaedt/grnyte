import { Stack } from 'expo-router'
import { TagSection } from '../../forms/fields/tags/TagSection'
import { useDraft } from '../../map/explore/filter/draft'
import { toggleTag } from '../../map/explore/filter/edit'
import { useFilterOptions } from '../../map/explore/filter/useFilterOptions'
import { SheetForm } from '../../map/sheet/SheetForm'
import { m } from '../../paraglide/messages'

export default function MapFilterTagsRoute() {
  const { rest, setRest } = useDraft()
  return (
    <>
      <Stack.Screen options={{ title: m.filter_tags() }} />
      <SheetForm>
        <TagSection
          chosen={rest.filter.tags ?? []}
          onToggle={(tag) => setRest((draft) => toggleTag(draft, tag))}
          tags={useFilterOptions().tags}
        />
      </SheetForm>
    </>
  )
}
