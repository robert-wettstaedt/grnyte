import { Host, Icon } from '@expo/ui'
import { FilledIconButton, IconButton } from '@expo/ui/jetpack-compose'
import { BRAND_COLORS } from '@grnyte/shared/theme/colors'
import { Stack } from 'expo-router'
import { View } from 'react-native'
import { nativeIcon } from '../../../icons/nativeIcon'
import { m } from '../../../paraglide/messages'
import { FLOATING_SHADOW } from '../../../theme/shadow'
import { filterLabel } from './filterLabel'
import { PillField } from './PillField.android'
import type { SearchRowProps } from './SearchRow'
import { SlideAway } from './SlideAway.android'

/** As `SearchRow.tsx`: a field like Material's search bar, with the filter's button inside. */
export function SearchRow({ filtered, onFilter, onFocus, onSearch, ref, search, shown }: SearchRowProps) {
  const Button = filtered ? FilledIconButton : IconButton
  return (
    <>
      <Stack.Screen options={{ headerShown: false }} />
      <SlideAway shown={shown}>
        <View style={{ borderRadius: 24, boxShadow: FLOATING_SHADOW }}>
          <Host matchContents={{ vertical: true }} seedColor={BRAND_COLORS.light.tint}>
            <PillField
              label={m.common_search()}
              onFocus={onFocus}
              onSearch={onSearch}
              placeholder={m.common_searchShort()}
              ref={ref}
              start={search}
              trailing={
                <Button onClick={onFilter}>
                  <Icon accessibilityLabel={filterLabel(filtered)} name={nativeIcon('filter')} size={24} />
                </Button>
              }
            />
          </Host>
        </View>
      </SlideAway>
    </>
  )
}
