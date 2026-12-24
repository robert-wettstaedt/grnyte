import { ASCENT_STATUS_COLORS } from '@grnyte/shared/theme/colors'
import { View } from 'react-native'
import { Icon } from '../../icons/Icon'
import { ASCENT_TYPES, groundOf, type AscentType } from '../types'

/** How an ascent went: the form's icon in the type's colour. The row says the word. */
export function TypeBadge({ type }: { type: AscentType }) {
  const color = ASCENT_STATUS_COLORS[type]
  return (
    <View
      style={{
        alignItems: 'center',
        backgroundColor: groundOf(color),
        borderRadius: 8,
        height: 24,
        justifyContent: 'center',
        width: 24,
      }}
    >
      <Icon {...ASCENT_TYPES[type].icon} color={color} size={15} />
    </View>
  )
}
