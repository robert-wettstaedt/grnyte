import { Platform } from 'react-native'

/** The map's bar: clear over the map on iOS, Material's own above it on Android. */
export const MAP_PAGE = {
  headerShadowVisible: false,
  headerTransparent: Platform.OS === 'ios',
  // `FormBar` hides the system's arrow too, but only after Android has measured the title beside it, which stays cut.
  ...(Platform.OS === 'android' && { headerBackVisible: false }),
}
