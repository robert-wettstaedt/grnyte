import { Platform, Pressable } from 'react-native'
import Svg, { Path } from 'react-native-svg'
import { Icon } from '../../../icons/Icon'
import { m } from '../../../paraglide/messages'
import { BarFade } from './BarFade'
import { Capsule } from './Capsule'

const IOS = Platform.OS === 'ios'
const SIZE = IOS ? 44 : 48

/** The cross in the bar. Not the system's own button on iOS, which can only vanish. */
export function CloseButton({ onPress, shown }: { onPress: () => void; shown: boolean }) {
  const cross = (
    <Pressable
      accessibilityLabel={m.common_close()}
      accessibilityRole="button"
      android_ripple={{ borderless: true, color: '#ffffff40' }}
      onPress={onPress}
      style={{ alignItems: 'center', height: SIZE, justifyContent: 'center', width: SIZE }}
      testID="closeViewer"
    >
      {IOS ? (
        // Drawn: iOS lays a grey strip under a bar that holds a symbol of its own.
        <Svg height={15} viewBox="0 0 17 17" width={15}>
          <Path d="M1 1 16 16M16 1 1 16" stroke="#fff" strokeLinecap="round" strokeWidth={2} />
        </Svg>
      ) : (
        <Icon color="#fff" name="close" />
      )}
    </Pressable>
  )
  return IOS ? (
    <Capsule round shown={shown}>
      {cross}
    </Capsule>
  ) : (
    <BarFade shown={shown}>{cross}</BarFade>
  )
}
