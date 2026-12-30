import { ASCENT_STATUS_COLORS } from '@grnyte/shared/theme/colors'
import { View } from 'react-native'
import { Icon } from '../../icons/Icon'
import { ASCENT_TYPES, groundOf, type AscentType } from '../types'

interface Props {
  radius?: number
  size?: number
  type: AscentType
}

/** How an ascent went: the form's icon in the type's colour. The row says the word. */
export function TypeBadge({ radius = 8, size = 24, type }: Props) {
  const color = ASCENT_STATUS_COLORS[type]
  return (
    <View
      style={{
        alignItems: 'center',
        backgroundColor: groundOf(color),
        borderRadius: radius,
        height: size,
        justifyContent: 'center',
        width: size,
      }}
    >
      <Icon {...ASCENT_TYPES[type].icon} color={color} size={size * 0.625} />
    </View>
  )
}
