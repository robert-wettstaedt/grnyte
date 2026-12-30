import { allTags } from '@grnyte/shared/entities/membership/region/tags'
import { m } from '../../../paraglide/messages'
import { PageField } from '../page/PageField'

interface Props {
  /** Opens the page that `TagsPage` stands on. */
  onOpen: () => void
  value: readonly string[]
  /** As `PageField`'s. */
  version?: string
}

/** A route's tags, in the order of the page they are chosen on. */
export const TagsField = ({ onOpen, value, version }: Props) => (
  <PageField
    label={m.routes_form_tagsLabel()}
    name="tags"
    onOpen={onOpen}
    optional
    value={allTags([value]).join(', ')}
    version={version}
  />
)
