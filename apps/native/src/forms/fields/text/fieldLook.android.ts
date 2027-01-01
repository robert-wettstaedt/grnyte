import { useMaterialColors } from '@expo/ui/jetpack-compose'
import { BRAND_COLORS } from '@grnyte/shared/theme/colors'
import { use } from 'react'
import { PlaceContext } from '../group/PlaceContext'

const NONE = 'transparent'

const corner = (outer: boolean) => (outer ? 16 : 4)

// shortcut: Material's field look of June 2026 by hand, until `@expo/ui` offers Compose's `TextFieldDefaults.tonalColors()`.
/** 16 dp corners, 4 dp where the field touches its neighbour, no line below, and a red fill on a failure. */
export function useFieldLook(failed: boolean) {
  const { first, last } = use(PlaceContext)
  const { errorContainer, onSurfaceVariant, outlineVariant, surfaceContainer } = useMaterialColors({
    seedColor: BRAND_COLORS.light.tint,
  })
  const top = corner(first)
  const bottom = corner(last)
  return {
    /** Whether no other field stands in its group. */
    alone: first && last,
    /** The fill, drawn around the whole field: Compose's own ends above the note. */
    box: {
      backgroundColor: failed ? errorContainer : surfaceContainer,
      borderBottomLeftRadius: bottom,
      borderBottomRightRadius: bottom,
      borderTopLeftRadius: top,
      borderTopRightRadius: top,
    },
    colors: {
      disabledContainerColor: NONE,
      disabledIndicatorColor: NONE,
      disabledLabelColor: onSurfaceVariant,
      disabledSupportingTextColor: onSurfaceVariant,
      errorContainerColor: NONE,
      errorIndicatorColor: NONE,
      focusedContainerColor: NONE,
      focusedIndicatorColor: NONE,
      focusedLabelColor: onSurfaceVariant,
      unfocusedContainerColor: NONE,
      unfocusedIndicatorColor: NONE,
    },
    faint: outlineVariant,
  }
}
