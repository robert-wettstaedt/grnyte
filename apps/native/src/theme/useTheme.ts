import { useColorScheme } from 'react-native'
import { IOS_ROLES, type Roles } from './roles'

/** The colour roles of the appearance the system has on. Android has its own file. */
export const useTheme = (): Roles => IOS_ROLES[useColorScheme() === 'dark' ? 'dark' : 'light']
