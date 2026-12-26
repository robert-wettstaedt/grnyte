import { FilterChip, Host, Text as MaterialText, Row } from '@expo/ui/jetpack-compose'
import { horizontalScroll, padding, testID } from '@expo/ui/jetpack-compose/modifiers'
import { BRAND_COLORS } from '@grnyte/shared/theme/colors'
import { View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { COLUMN } from '../../ui/column'
import type { TypeFilterProps } from './filter'
import { typeLabels } from './typeLabels'

/** The filter as Material's chips in a row that scrolls sideways. */
export function TypeFilter({ choices, onChange, value }: TypeFilterProps) {
  return (
    <SafeAreaView edges={['left', 'right']}>
      <View style={COLUMN}>
        <Host matchContents={{ vertical: true }} seedColor={BRAND_COLORS.light.tint} style={{ width: '100%' }}>
          <Row horizontalArrangement={{ spacedBy: 8 }} modifiers={[horizontalScroll(), padding(16, 4, 16, 4)]}>
            {typeLabels(choices).map(({ key, label }) => (
              <FilterChip
                key={key}
                modifiers={[testID(`ascentFilter-${key}`)]}
                onClick={() => onChange(key)}
                selected={key === value}
              >
                <FilterChip.Label>
                  <MaterialText>{label}</MaterialText>
                </FilterChip.Label>
              </FilterChip>
            ))}
          </Row>
        </Host>
      </View>
    </SafeAreaView>
  )
}
