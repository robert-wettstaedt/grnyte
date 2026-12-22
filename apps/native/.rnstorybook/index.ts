// First: it sets up the polyfills the other Storybook packages need.
import '@storybook/react-native/polyfills'
import AsyncStorage from '@react-native-async-storage/async-storage'
import { LiteUI } from '@storybook/react-native-ui-lite'
import { view } from './storybook.requires'

export default view.getStorybookUI({
  CustomUIComponent: LiteUI,
  storage: { getItem: AsyncStorage.getItem, setItem: AsyncStorage.setItem },
})
