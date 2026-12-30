import { CircularProgressIndicator, Host, Icon, ListItem, Text } from '@expo/ui/jetpack-compose'
import { clickable, size, testID } from '@expo/ui/jetpack-compose/modifiers'
import { BRAND_COLORS } from '@grnyte/shared/theme/colors'
import { View } from 'react-native'
import { useRow } from '../../../../forms/fields/check/rows.android'
import { useFieldLook } from '../../../../forms/fields/text/fieldLook.android'
import { nativeIcon } from '../../../../icons/nativeIcon'
import { useTheme } from '../../../../theme/useTheme'
import type { LocationRowProps } from './row'

/** As `LocationRow.tsx`: Material's list item on the ground of the form's fields. */
// fallow-ignore-next-line complexity -- CRAP only: no component runner; its states have stories
export function LocationRow({
  busy = false,
  destructive,
  failed = false,
  field,
  icon,
  label,
  name,
  note,
  onPress,
}: LocationRowProps) {
  const colors = useTheme()
  const row = useRow(field)
  const { box } = useFieldLook(failed)
  const ink = destructive ? colors.error : colors.text
  return (
    // Clipped for the ripple.
    <View ref={row} style={[box, { overflow: 'hidden' }]}>
      <Host matchContents={{ vertical: true }} seedColor={BRAND_COLORS.light.tint} style={{ width: '100%' }}>
        <ListItem
          colors={{ containerColor: 'transparent' }}
          // Drawn anew when the note comes: a slot that is added later never shows.
          key={note == null ? 'plain' : 'noted'}
          modifiers={[...(busy ? [] : [clickable(onPress)]), testID(name)]}
        >
          <ListItem.LeadingContent>
            {busy ? (
              <CircularProgressIndicator color={colors.tint} modifiers={[size(24, 24)]} strokeWidth={2} />
            ) : (
              <Icon source={nativeIcon(icon) as number} tint={destructive ? colors.error : colors.muted} />
            )}
          </ListItem.LeadingContent>
          <ListItem.HeadlineContent>
            <Text color={busy ? colors.muted : ink} style={{ typography: 'bodyLarge' }}>
              {label}
            </Text>
          </ListItem.HeadlineContent>
          {note != null && (
            <ListItem.SupportingContent>
              <Text color={failed ? colors.error : colors.muted} style={{ typography: 'bodySmall' }}>
                {note}
              </Text>
            </ListItem.SupportingContent>
          )}
        </ListItem>
      </Host>
    </View>
  )
}
