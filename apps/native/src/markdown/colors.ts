import { getGradeBand, getGradeColor } from '@grnyte/shared/theme/colors'
import { useColorScheme } from 'react-native'

export type MarkdownColors = typeof COLORS.light

// shortcut: the roles of the theme module (#1265) under its names, written out; `useTheme` replaces them.
const COLORS = {
  dark: {
    background: '#000000',
    border: '#38383a',
    muted: '#ebebf599',
    surface: '#1c1c1e',
    text: '#ffffff',
    tint: '#b66edb',
  },
  light: {
    background: '#ffffff',
    border: '#c6c6c8',
    // Darker than the iOS secondary label, which small text cannot be read in on white.
    muted: '#3c3c43bf',
    surface: '#f2f2f7',
    text: '#000000',
    tint: '#9549ba',
  },
}

export const useMarkdownColors = (): MarkdownColors => COLORS[useColorScheme() === 'dark' ? 'dark' : 'light']

/** Dark text on the two light bands: the PWA's white is hard to read there. */
export const badgeColors = (gradeId: number) => ({
  backgroundColor: getGradeColor(gradeId),
  color: (getGradeBand(gradeId) ?? 1) <= 2 ? '#18181b' : '#ffffff',
})
