import { FieldGroup } from '@expo/ui'
import { RNHostView } from '@expo/ui/swift-ui'
import { listRowBackground, listRowInsets } from '@expo/ui/swift-ui/modifiers'
import { LoadingScreen } from '../../../loading/screen/LoadingScreen'
import { SearchNotice } from '../../../ui/notice/SearchNotice'
import { NameSearch } from '../../../ui/search/NameSearch'
import { RowSections } from './RowSections'
import { useRows, type FirstAscensionistsPageProps } from './useRows'

/** The region's first ascensionists with a checkmark, and a search that also adds a name, for the `FormBody` of a page of a form. */
export function FirstAscensionistsPage(props: FirstAscensionistsPageProps) {
  const { nobody, ...rows } = useRows(props)
  const { onSearch, search } = props
  return (
    <LoadingScreen>
      {onSearch && <NameSearch onSearch={onSearch} />}
      {nobody ? (
        <FieldGroup.Section
          modifiers={[listRowBackground('clear'), listRowInsets({ bottom: 0, leading: 0, top: 0, trailing: 0 })]}
        >
          <RNHostView matchContents={{ vertical: true }}>
            <SearchNotice announce query={search.trim()} />
          </RNHostView>
        </FieldGroup.Section>
      ) : (
        <RowSections {...rows} />
      )}
    </LoadingScreen>
  )
}
