import type { NativeStackNavigationOptions } from 'expo-router'
import { Platform } from 'react-native'
import type { MediaFile } from '../../files'
import { BarFade } from './BarFade'
import { CloseButton } from './CloseButton'
import { ViewerTitle } from './ViewerTitle'

/** What the viewer puts into the system's bar. The bar stays and its contents fade: hiding it starts an iOS modal over. */
export function viewerBar(
  file: MediaFile | undefined,
  shown: boolean,
  onClose: () => void,
): NativeStackNavigationOptions {
  const close = <CloseButton onPress={onClose} shown={shown} />
  return {
    // Keeps white on a bright photo legible, the clock included.
    headerBackground: () => (
      <BarFade
        shown={shown}
        style={{ backgroundImage: 'linear-gradient(#000000b3, #00000099 88%, #00000000)', flex: 1 }}
      />
    ),
    headerTitle: file == null ? '' : () => <ViewerTitle file={file} shown={shown} />,
    ...(Platform.OS === 'ios'
      ? // The button brings its own glass.
        { unstable_headerLeftItems: () => [{ element: close, hidesSharedBackground: true, type: 'custom' }] }
      : { headerLeft: () => close }),
  }
}
