import { useColorScheme } from 'react-native'
import { fromMaterial, type Roles } from './roles'

// shortcut: Material's tonal-spot palette for the violet seed (BRAND_COLORS.light.tint), written out; `useMaterialColors` replaces it once `@expo/ui` 58.2 can be installed.
const ROLES: { dark: Roles; light: Roles } = {
  dark: fromMaterial({
    error: '#ffb4ab',
    onPrimary: '#442254',
    onSecondaryContainer: '#f1dcf4',
    onSurface: '#e9e0e7',
    onSurfaceVariant: '#cec3ce',
    outline: '#978e97',
    primary: '#e3b7f4',
    secondaryContainer: '#504255',
    surface: '#161217',
    surfaceContainer: '#231e23',
  }),
  light: fromMaterial({
    error: '#ba1a1a',
    onPrimary: '#ffffff',
    onSecondaryContainer: '#504255',
    onSurface: '#1e1a1f',
    onSurfaceVariant: '#4c444d',
    outline: '#7d747e',
    primary: '#755085',
    secondaryContainer: '#f1dcf4',
    surface: '#fff7fc',
    surfaceContainer: '#f5ebf3',
  }),
}

/** The colour roles of the appearance the system has on. */
export const useTheme = (): Roles => ROLES[useColorScheme() === 'dark' ? 'dark' : 'light']
