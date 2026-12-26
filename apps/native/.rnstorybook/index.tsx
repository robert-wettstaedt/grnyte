// First: it sets up the polyfills the other Storybook packages need.
import '@storybook/react-native/polyfills'
import AsyncStorage from '@react-native-async-storage/async-storage'
import { LiteUI } from '@storybook/react-native-ui-lite'
import { View } from 'react-native'
import { swallowsOutsideTap } from '../src/ui/bubble/outsideTap'
import { view } from './storybook.requires'

const Stories = view.getStorybookUI({
  CustomUIComponent: LiteUI,
  storage: { getItem: AsyncStorage.getItem, setItem: AsyncStorage.setItem },
})

/** The stories in the same outer view as the app. */
export default function Root() {
  return (
    <View {...swallowsOutsideTap} style={{ flex: 1 }}>
      <Stories />
    </View>
  )
}
