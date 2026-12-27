import { OfflineManager, TransformRequestManager } from '@maplibre/maplibre-react-native'
import Constants from 'expo-constants'
import { nameApp, sizeCache } from './policy'

// Once, when the first map or feed loads: before any tile is asked for.
nameApp(TransformRequestManager, Constants.expoConfig?.version ?? '0.0.0')
/** Before a picture is taken, and once a map has loaded. */
export const retryCacheSize = sizeCache(OfflineManager)
