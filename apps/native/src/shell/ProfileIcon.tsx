import { Text, View } from 'react-native'
import { Icon } from '../icons/Icon'
import { initials } from './tabs'

type Props = { color: string; name?: string }

/** The person's initials, and the profile icon until their name has synced. */
export function ProfileIcon({ color, name }: Props) {
  const letters = initials(name ?? '')
  if (letters === '') return <Icon color={color} name="profile" />
  return (
    <View
      style={{
        alignItems: 'center',
        borderColor: color,
        borderRadius: 12,
        borderWidth: 1.5,
        height: 24,
        justifyContent: 'center',
        width: 24,
      }}
    >
      {/* An icon, so it keeps its size when the system text grows. */}
      <Text allowFontScaling={false} style={{ color, fontSize: 11, fontWeight: '700' }}>
        {letters}
      </Text>
    </View>
  )
}
