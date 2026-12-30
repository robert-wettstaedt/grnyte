import {
  getGradeBand,
  GRADE_COLORS,
  GRADE_TEXT_COLORS,
  UNGRADED_COLOR,
  UNGRADED_COLOR_DARK,
  UNGRADED_TEXT_COLOR,
} from '@grnyte/shared/theme/colors'
import { useColorScheme } from 'react-native'

/** The ground of a grade's badge and the text on it. Without a grade it is grey, a darker one in dark appearance. */
export function useGradeColors(gradeId: null | number | undefined) {
  const dark = useColorScheme() === 'dark'
  const band = getGradeBand(gradeId)
  if (band == null) return { ground: dark ? UNGRADED_COLOR_DARK : UNGRADED_COLOR, ink: UNGRADED_TEXT_COLOR }
  return { ground: GRADE_COLORS[band - 1], ink: GRADE_TEXT_COLORS[band - 1] }
}
