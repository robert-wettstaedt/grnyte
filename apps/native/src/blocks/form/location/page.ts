import { Platform } from 'react-native'

/** The map's bar: clear over the map on iOS, Material's own above it on Android. */
export const MAP_PAGE = { headerShadowVisible: false, headerTransparent: Platform.OS === 'ios' }
