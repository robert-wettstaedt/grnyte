import { Platform, StyleSheet, useColorScheme, useWindowDimensions } from 'react-native'
import { useTheme } from '../theme/useTheme'

const IOS = Platform.OS === 'ios'

/** The width of the picture at the start of a row, a badge or an icon. */
export const BADGE = 24
/** Between that picture and the text. */
export const PICTURE_GAP = 12

/** The room beside a group, and between its edge and its content: iOS 26 lists, Material's list items. */
export const GROUP = { margin: 16, padding: IOS ? 20 : 16 }
/** Where the text of a row starts, beside its badge. */
export const TEXT_START = GROUP.padding + BADGE + PICTURE_GAP

/** The corners of a group, and of a card that holds one. */
export const OUTER = IOS ? 26 : 16
const INNER = IOS ? 0 : 4
const GAP = IOS ? 0 : 2

/** How high a row's first line is, 22 high text or the badge beside it. What stands beside the line shares its middle. */
export const useFirstLine = () => Math.max(BADGE, 22 * useWindowDimensions().fontScale)

/** How far down a picture of this height starts to share that middle once large text is higher than it. */
export const useFirstLineInset = (height: number) => Math.max(0, (useFirstLine() - height) / 2)

/** The corners of a row in a group. Android's rows stand apart by a gap, iOS draws a line (`SEPARATOR`). */
export function groupRow(first: boolean, last: boolean) {
  const top = first ? OUTER : INNER
  const bottom = last ? OUTER : INNER
  return {
    borderBottomLeftRadius: bottom,
    borderBottomRightRadius: bottom,
    borderTopLeftRadius: top,
    borderTopRightRadius: top,
    marginHorizontal: GROUP.margin,
    marginTop: first ? 0 : GAP,
    overflow: 'hidden' as const,
  }
}

/** The line below a row, null on Android. Its `left` is where the row's text starts. */
export const SEPARATOR = IOS
  ? ({ bottom: 0, height: StyleSheet.hairlineWidth, position: 'absolute', right: GROUP.padding } as const)
  : null

/** The words above a group, in the `heading` colour below. */
export const GROUP_HEADING = IOS
  ? ({ fontSize: 17, fontWeight: '600', lineHeight: 22 } as const)
  : ({ fontSize: 14, fontWeight: '500', lineHeight: 20 } as const)

/** The colours of cards on a page of their own shade: the card is the lighter one of the two, on both systems. */
export function useCardColors() {
  const { background, surface } = useTheme()
  return useColorScheme() === 'dark' ? { card: surface, page: background } : { card: background, page: surface }
}

/** The colours of a grouped page. In light mode iOS puts white groups on grey. */
export function useGroupColors() {
  const { background, muted, surface, tint } = useTheme()
  const heading = IOS ? muted : tint
  const swapped = useColorScheme() !== 'dark' && IOS
  return swapped ? { group: background, heading, page: surface } : { group: surface, heading, page: background }
}

/** The colours of groups in a `grouped` sheet. It has the colour of a card, so Apple's are lighter still in dark mode. */
export function useSheetGroupColors() {
  const { background, border } = useTheme()
  const dark = useColorScheme() === 'dark'
  return IOS && dark ? { group: '#2c2c2e', line: '#545458' } : { group: background, line: border }
}
