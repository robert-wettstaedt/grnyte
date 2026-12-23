import { MAP_THEMES } from '@grnyte/shared/map/markers/look'
import { useColorScheme } from 'react-native'

export const useScheme = () => (useColorScheme() === 'dark' ? 'dark' : 'light')

export const useMapTheme = () => MAP_THEMES[useScheme()]
