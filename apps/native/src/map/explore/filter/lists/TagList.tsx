import { FieldGroup, ListItem } from '@expo/ui'
import type { ParsedRouteFilter } from '@grnyte/shared/map/explore/filter'
import { SheetForm } from '../../../sheet/SheetForm'
import { toggleTag } from '../edit'
import { selectable } from '../rows/selectable'

interface Props {
  draft: ParsedRouteFilter
  onChange: (draft: ParsedRouteFilter) => void
  tags: string[]
}

export function TagList({ draft, onChange, tags }: Props) {
  return (
    <SheetForm>
      <FieldGroup.Section>
        {tags.map((tag) => (
          <ListItem
            key={tag}
            {...selectable(draft.filter.tags?.includes(tag) ?? false, () => onChange(toggleTag(draft, tag)))}
          >
            {tag}
          </ListItem>
        ))}
      </FieldGroup.Section>
    </SheetForm>
  )
}
