import { Host, Icon } from '@expo/ui'
import { FilledIconButton, IconButton } from '@expo/ui/jetpack-compose'
import { BRAND_COLORS } from '@grnyte/shared/theme/colors'
import { Stack } from 'expo-router'
import { Animated, StyleSheet, View } from 'react-native'
import { nativeIcon } from '../../../icons/nativeIcon'
import { m } from '../../../paraglide/messages'
import { FLOATING_SHADOW } from '../../../theme/shadow'
import { useSpring } from '../../../ui/motion/useSpring'
import { PillField } from '../../../ui/search/PillField.android'
import { filterLabel } from './filterLabel'
import type { SearchRowProps } from './SearchRow'
import { SlideAway } from './SlideAway.android'

const styles = StyleSheet.create({ shadow: { borderRadius: 24, boxShadow: FLOATING_SHADOW } })

/** As `SearchRow.tsx`: a field like Material's search bar, with the filter's button inside. */
export function SearchRow({
  filtered,
  onEnd,
  onFilter,
  onFocus,
  onSearch,
  onSubmit,
  ref,
  search,
  shown,
  typing,
}: SearchRowProps) {
  const Button = filtered ? FilledIconButton : IconButton
  const floating = useSpring(typing ? 0 : 1)
  return (
    <>
      <Stack.Screen options={{ headerShown: false }} />
      <SlideAway shown={shown}>
        <View style={{ borderRadius: 24 }}>
          {/* Over the list the field lies on the page, as Material's search view: only over the map does it float. */}
          <Animated.View style={[StyleSheet.absoluteFill, styles.shadow, { opacity: floating }]} />
          <Host matchContents={{ vertical: true }} seedColor={BRAND_COLORS.light.tint}>
            <PillField
              label={m.common_search()}
              onBack={typing ? onEnd : undefined}
              onFocus={onFocus}
              onSearch={onSearch}
              onSubmit={onSubmit}
              placeholder={m.common_searchShort()}
              ref={ref}
              start={search}
              // The list does not follow the filter, so its button waits until the search is over.
              trailing={
                typing ? undefined : (
                  <Button onClick={onFilter}>
                    <Icon accessibilityLabel={filterLabel(filtered)} name={nativeIcon('filter')} size={24} />
                  </Button>
                )
              }
            />
          </Host>
        </View>
      </SlideAway>
    </>
  )
}
