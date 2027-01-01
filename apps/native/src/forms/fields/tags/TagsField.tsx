import { allTags } from '@grnyte/shared/entities/membership/region/tags'
import { m } from '../../../paraglide/messages'
import { heldOf, type Held } from '../check/fieldProps'
import { PageField } from '../page/PageField'

type Props = Held<readonly string[]> & {
  /** Opens the page that `TagsPage` stands on. */
  onOpen: () => void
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
    version={version}
    {...heldOf(value, (tags) => allTags([tags]).join(', '))}
  />
)
