import { Host } from '@expo/ui'
import en from '@grnyte/shared/messages/en'
import { BRAND_COLORS } from '@grnyte/shared/theme/colors'
import { View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import type { ClimberSearchProps } from './ClimberSearch'
import { PillField } from './PillField.android'

/** As `ClimberSearch.tsx`, above the list: a sheet's title bar has no room for a search on Android. */
export function ClimberSearch({ onSearch }: ClimberSearchProps) {
  const insets = useSafeAreaInsets()
  return (
    <View style={{ paddingLeft: insets.left + 16, paddingRight: insets.right + 16, paddingTop: 16 }}>
      <Host matchContents={{ vertical: true }} seedColor={BRAND_COLORS.light.tint}>
        <PillField label={en.filter_searchFirstAscensionists} onSearch={onSearch} placeholder={en.common_searchShort} />
      </Host>
    </View>
  )
}
