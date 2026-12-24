import { View } from 'react-native'
import { BackButton } from './BackButton'

/** As `backBar.tsx`: the app's own arrow on every page that can go back. */
export const backBar = {
  headerBackVisible: false,
  headerLeft: ({ canGoBack }: { canGoBack?: boolean }) =>
    canGoBack && (
      // The title bar leaves no room between its button and the title.
      <View style={{ marginRight: 12 }}>
        <BackButton />
      </View>
    ),
}
