import { useMaterialColors } from '@expo/ui/jetpack-compose'
import { BRAND_COLORS } from '@grnyte/shared/theme/colors'
import { fromMaterial, type Roles } from './roles'

/** The colour roles of the appearance the system has on: Material's palette for the violet. */
export const useTheme = (): Roles => fromMaterial(useMaterialColors({ seedColor: BRAND_COLORS.light.tint }))
