import { Linking, Platform, Share } from 'react-native'
import { API_ORIGIN } from '../sync/native'
import { directionsUrl } from './directions'
import { shareContent } from './share'

/** The share sheet with the web app's link to `path` (`/blocks/7`). A sheet that does not open is the whole failure. */
export const shareLink = (path: string) =>
  void Share.share(shareContent(Platform.OS, `${API_ORIGIN}${path}`)).catch(() => undefined)

/** Directions in a maps app. With none on the phone nothing opens, and that is the whole failure. */
export const openDirections = (spot: { lat: number; long: number }) =>
  void Linking.openURL(directionsUrl(Platform.OS, spot)).catch(() => undefined)
