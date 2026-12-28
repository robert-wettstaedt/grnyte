import { Host } from '@expo/ui'
import { BRAND_COLORS } from '@grnyte/shared/theme/colors'
import { TagSection } from './TagSection'
import { useTags, type TagsPageProps } from './useTags'

/** As `TagsPage.tsx`. Android's `FormBody` brings no `Host`. */
export const TagsPage = (props: TagsPageProps) => (
  <Host matchContents={{ vertical: true }} seedColor={BRAND_COLORS.light.tint}>
    <TagSection {...useTags(props)} />
  </Host>
)
