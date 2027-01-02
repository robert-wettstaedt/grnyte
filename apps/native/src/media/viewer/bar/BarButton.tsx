import type { ReactNode } from 'react'
import { Platform } from 'react-native'
import { PressableButton } from '../../../ui/press/PressableButton'
import { ON_PHOTO } from '../../../ui/press/usePressEffect'
import { BarFade } from './BarFade'
import { Capsule } from './Capsule'

const IOS = Platform.OS === 'ios'
export const BAR_BUTTON_SIZE = IOS ? 44 : 48
/** Nothing to see, but a ground: on Android a press on a view without one also reaches the page's gestures. */
export const TOUCH_GROUND = '#00000001'

type Props = { children: ReactNode; label: string; onPress: () => void; shown: boolean; testID: string }

/** A round button over a photo or video: glass on iOS, its white glyph alone on Android. */
export function BarButton({ children, label, onPress, shown, testID }: Props) {
  const button = (
    <PressableButton
      accessibilityLabel={label}
      accessibilityRole="button"
      atOnce
      // The glass around it answers.
      dim={1}
      onPress={onPress}
      ripple={ON_PHOTO}
      round
      style={{
        alignItems: 'center',
        backgroundColor: TOUCH_GROUND,
        height: BAR_BUTTON_SIZE,
        justifyContent: 'center',
        width: BAR_BUTTON_SIZE,
      }}
      testID={testID}
    >
      {children}
    </PressableButton>
  )
  return IOS ? (
    <Capsule interactive round shown={shown}>
      {button}
    </Capsule>
  ) : (
    <BarFade shown={shown}>{button}</BarFade>
  )
}
