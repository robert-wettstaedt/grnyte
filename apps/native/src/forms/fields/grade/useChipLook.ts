import { getGradeBand, GRADE_TEXT_COLORS } from '@grnyte/shared/theme/colors'
import { useWindowDimensions } from 'react-native'
import { useReducedMotion } from '../../../loading/reducedMotion'
import { m } from '../../../paraglide/messages'
import { useTheme } from '../../../theme/useTheme'
import { LARGE_TEXT } from '../../../ui/a11y/textScale'

/** What the grade's chip has in common on both systems. */
export function useChipLook(gradeId: number | undefined, opens = false) {
  const { muted } = useTheme()
  const large = useWindowDimensions().fontScale > LARGE_TEXT
  const still = useReducedMotion()
  const band = getGradeBand(gradeId)
  return {
    empty: band == null,
    ink: band == null ? muted : GRADE_TEXT_COLORS[band - 1],
    muted,
    still,
    /** Its width is every chip's, so that nothing moves with the grade. In large text "Choose" leaves no room for minus and plus. */
    widest: large || !opens ? '8C+' : m.form_choose(),
  }
}
