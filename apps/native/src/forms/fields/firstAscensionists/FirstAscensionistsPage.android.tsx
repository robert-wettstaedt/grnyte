import { Column, Host } from '@expo/ui'
import { BRAND_COLORS } from '@grnyte/shared/theme/colors'
import { LoadingScreen } from '../../../loading/screen/LoadingScreen'
import { m } from '../../../paraglide/messages'
import { SearchNotice } from '../../../ui/notice/SearchNotice'
import { PillField } from '../../../ui/search/PillField.android'
import { RowSections } from './RowSections'
import { useRows, type FirstAscensionistsPageProps } from './useRows'

/** As `FirstAscensionistsPage.tsx`, with the search above the list. Android's `FormBody` brings no `Host`. */
export function FirstAscensionistsPage(props: FirstAscensionistsPageProps) {
  const { nobody, ...rows } = useRows(props)
  const { onSearch, search } = props
  return (
    <LoadingScreen>
      {onSearch && (
        <Host matchContents={{ vertical: true }} seedColor={BRAND_COLORS.light.tint}>
          <PillField
            label={m.filter_searchFirstAscensionists()}
            names
            onSearch={onSearch}
            placeholder={m.common_searchShort()}
            start={search}
          />
        </Host>
      )}
      {nobody ? (
        <SearchNotice announce query={search.trim()} />
      ) : (
        <Host matchContents={{ vertical: true }} seedColor={BRAND_COLORS.light.tint}>
          <Column spacing={24}>
            <RowSections {...rows} />
          </Column>
        </Host>
      )}
    </LoadingScreen>
  )
}
