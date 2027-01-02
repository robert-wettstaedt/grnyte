import type { ListItemProps } from '@expo/ui'
import { Box, RNHostView } from '@expo/ui/jetpack-compose'
import { background, clip, padding, semantics, Shapes, size } from '@expo/ui/jetpack-compose/modifiers'
import type { ReactNode } from 'react'
import { PixelRatio } from 'react-native'
import { m } from '../paraglide/messages'
import { Avatar, ROW_AVATAR } from '../profile/Avatar'
import { useTheme } from '../theme/useTheme'
import type { Member } from './region'

// A bar in the line box of Material's text, so a row is as tall with it as with its text. Compose's own box: the
// row draws no React Native view in its title or second line. It stands still, since Expo UI's alpha does not animate.
// `said` is false for a second bar of one row, which would read "Loading" twice.
const bar = (color: string, line: number, length: number, said = true) => {
  const box = line * PixelRatio.getFontScale()
  return (
    <Box
      modifiers={[
        padding(0, box * 0.2, 0, box * 0.2),
        size(length, box * 0.6),
        clip(Shapes.RoundedCorner(6)),
        background(color),
        ...(said ? [semantics({ contentDescription: m.common_syncing() })] : []),
      ]}
    />
  )
}

const disc = (color: string) => (
  <Box modifiers={[size(ROW_AVATAR, ROW_AVATAR), clip(Shapes.Circle), background(color)]} />
)

const here = ({ id, invitedBy, name, role }: Member): Partial<ListItemProps> => ({
  children: name,
  leading: (
    <RNHostView matchContents>
      <Avatar name={name} />
    </RNHostView>
  ),
  supportingText:
    [role, invitedBy && m.regions_invitedBy({ name: invitedBy })].filter(Boolean).join(' · ') || undefined,
  testID: invitedBy ? `member-${id}-invited` : `member-${id}`,
})

const WAITING = [undefined, undefined, undefined]

/** As `rows.tsx`: Material puts a value below the name, as the settings do. Nothing pulses here. */
export function useRows(_waiting = false) {
  // The placeholder's own color is the ground of a Material row.
  const { divider } = useTheme()

  /** A row's title. */
  const title = (text: string | undefined): ReactNode => text ?? bar(divider, 24, 140)

  // Compose adds no second line to a row that stays: another `testID` draws the row anew.
  const value = (testID: string, text: string | undefined): Partial<ListItemProps> => ({
    supportingText: text ?? bar(divider, 20, 96),
    testID: text == null ? `${testID}Waiting` : testID,
  })

  /** A member who has not arrived. */
  const waiting = (index: number): Partial<ListItemProps> => ({
    children: bar(divider, 24, 140),
    leading: disc(divider),
    supportingText: bar(divider, 20, 96, false),
    testID: `memberWaiting-${index}`,
  })

  /** A member: the role below the name, as a region's in the settings, and who invited them on the same line. */
  const member = (of: Member | undefined, index: number) => (of ? here(of) : waiting(index))

  /** The members' rows, or three in their place while they are on their way. */
  const members = (list: readonly Member[] | undefined) => (list ?? WAITING).map(member)

  return { members, title, value }
}
