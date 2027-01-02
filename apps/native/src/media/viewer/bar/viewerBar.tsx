import type { NativeStackNavigationOptions } from 'expo-router'
import { Platform } from 'react-native'
import Svg, { Path } from 'react-native-svg'
import { Icon } from '../../../icons/Icon'
import { m } from '../../../paraglide/messages'
import type { MediaFile } from '../../files'
import { BarButton } from './BarButton'
import { BAR_GROUND, BarFade } from './BarFade'
import { ViewerTitle } from './ViewerTitle'

/** What the viewer puts into the system's bar. The bar stays and its contents fade: hiding it starts an iOS modal over. */
export function viewerBar(
  file: MediaFile | undefined,
  shown: boolean,
  onClose: () => void,
): NativeStackNavigationOptions {
  // Not the system's own button on iOS, which can only vanish.
  const close = (
    <BarButton label={m.common_close()} onPress={onClose} shown={shown} testID="closeViewer">
      {Platform.OS === 'ios' ? (
        // Drawn: iOS lays a grey strip under a bar that holds a symbol of its own.
        <Svg height={15} viewBox="0 0 17 17" width={15}>
          <Path d="M1 1 16 16M16 1 1 16" stroke="#fff" strokeLinecap="round" strokeWidth={2} />
        </Svg>
      ) : (
        <Icon color="#fff" name="close" />
      )}
    </BarButton>
  )
  return {
    headerBackground: () => <BarFade shown={shown} style={BAR_GROUND} />,
    headerTitle: file == null ? '' : () => <ViewerTitle file={file} shown={shown} />,
    ...(Platform.OS === 'ios'
      ? // The button brings its own glass.
        { unstable_headerLeftItems: () => [{ element: close, hidesSharedBackground: true, type: 'custom' }] }
      : { headerLeft: () => close }),
  }
}
