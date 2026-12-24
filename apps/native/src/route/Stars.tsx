import { View } from 'react-native'
import { Icon } from '../icons/Icon'
import { useTheme } from '../theme/useTheme'

const STARS = [1, 2, 3]

/** A rating out of three. Whatever holds it says the number: the stars are not read out. */
export function Stars({ rating }: { rating: number }) {
  const { muted, text } = useTheme()
  return (
    <View style={{ flexDirection: 'row', gap: 1 }}>
      {STARS.map((star) => (
        <Icon color={star <= rating ? text : muted} filled={star <= rating} key={star} name="star" size={12} />
      ))}
    </View>
  )
}
