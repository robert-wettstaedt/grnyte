import { HStack, Image } from '@expo/ui/swift-ui'
import { foregroundStyle } from '@expo/ui/swift-ui/modifiers'
import { nativeIcon } from '../../../../icons/nativeIcon'
import { useTheme } from '../../../../theme/useTheme'
import { STARS, type Stars } from './rating'

/** A rating as the row of a form shows it. */
export function RatingStars({ value = 0 }: { value?: 0 | Stars }) {
  const colors = useTheme()
  return (
    <HStack spacing={2}>
      {STARS.map((star) => (
        <Image
          key={star}
          modifiers={[foregroundStyle(star <= value ? colors.tint : colors.muted)]}
          systemName={nativeIcon('star', star <= value) as 'star'}
        />
      ))}
    </HStack>
  )
}
