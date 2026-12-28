import { TagSection } from './TagSection'
import { useTags, type TagsPageProps } from './useTags'

/** Every tag of the region with a checkmark, for the `FormBody` of a page of a form. */
export const TagsPage = (props: TagsPageProps) => <TagSection {...useTags(props)} />
