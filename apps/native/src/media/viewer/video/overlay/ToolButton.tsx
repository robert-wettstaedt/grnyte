import type { IconName } from '@grnyte/shared/theme/icons'
import { Platform } from 'react-native'
import { Icon } from '../../../../icons/Icon'
import { BarButton } from '../../bar/BarButton'

type Props = { icon: IconName; label: string; onPress: () => void; shown: boolean; testID: string }

/** A playback button over the video, as the viewer's close button. */
export function ToolButton({ icon, ...button }: Props) {
  return (
    <BarButton {...button}>
      <Icon color="#fff" name={icon} size={Platform.OS === 'ios' ? 20 : 24} />
    </BarButton>
  )
}
