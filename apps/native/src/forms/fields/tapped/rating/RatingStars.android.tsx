import { Icon, Row } from '@expo/ui/jetpack-compose'
import { nativeIcon } from '../../../../icons/nativeIcon'
import { useTheme } from '../../../../theme/useTheme'
import { STARS, type Stars } from './rating'

/** As `RatingStars.tsx`. */
export function RatingStars({ value = 0 }: { value?: 0 | Stars }) {
  const colors = useTheme()
  return (
    <Row horizontalArrangement={{ spacedBy: 2 }}>
      {STARS.map((star) => (
        <Icon
          key={star}
          size={24}
          source={nativeIcon('star', star <= value) as number}
          tint={star <= value ? colors.tint : colors.muted}
        />
      ))}
    </Row>
  )
}
