import { Box, Column, Host, Row, Text } from '@expo/ui/jetpack-compose'
import {
  alpha,
  clickable,
  defaultMinSize,
  fillMaxWidth,
  padding,
  testID,
  weight,
} from '@expo/ui/jetpack-compose/modifiers'
import { BRAND_COLORS } from '@grnyte/shared/theme/colors'
import type { ComponentProps } from 'react'
import { useWindowDimensions, View } from 'react-native'
import { useTheme } from '../../../theme/useTheme'
import { LARGE_TEXT } from '../../../ui/a11y/textScale'
import { useFieldLook } from '../text/fieldLook.android'
import type { FieldRowProps } from './FieldRow'

/** As `FieldRow.tsx`, in the look of Material's filled field. `modifiers` make one control of the whole row. */
export function FieldRow({
  below,
  children,
  failed,
  label = '',
  modifiers = [],
  name,
  note,
  onLabelPress,
  room,
}: FieldRowProps & { modifiers?: ComponentProps<typeof Column>['modifiers'] }) {
  const { box } = useFieldLook(failed)
  const colors = useTheme()
  const large = useWindowDimensions().fontScale > LARGE_TEXT
  const stacked = below ?? large
  const title = (
    <Text
      color={failed ? colors.error : colors.text}
      modifiers={[
        stacked ? padding(0, 12, 0, 0) : weight(1),
        ...(onLabelPress ? [clickable(onLabelPress, { indication: false })] : []),
      ]}
      style={{ typography: 'bodyLarge' }}
    >
      {label}
    </Text>
  )
  return (
    // Clipped for the ripple of a row that is one control.
    <View style={[box, { overflow: 'hidden' }]}>
      <Host matchContents={{ vertical: true }} seedColor={BRAND_COLORS.light.tint} style={{ width: '100%' }}>
        <Column modifiers={[fillMaxWidth(), ...modifiers, padding(16, 0, 8, 0)]}>
          {stacked && title}
          <Row
            horizontalArrangement={{ spacedBy: 4 }}
            modifiers={[fillMaxWidth(), defaultMinSize({ minHeight: 56 })]}
            verticalAlignment="center"
          >
            {!stacked && title}
            {children}
          </Row>
          {(note != null || (room != null && !large)) && (
            <Box modifiers={[padding(0, 0, 8, 8)]}>
              {room != null && !large && (
                <Text modifiers={[alpha(0)]} style={{ typography: 'bodySmall' }}>
                  {room}
                </Text>
              )}
              <Text
                color={failed ? colors.error : colors.muted}
                modifiers={[testID(`${name}-note`)]}
                style={{ typography: 'bodySmall' }}
              >
                {note ?? ''}
              </Text>
            </Box>
          )}
        </Column>
      </Host>
    </View>
  )
}
