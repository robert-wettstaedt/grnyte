import { Text, type ListItemProps } from '@expo/ui'
import {
  accessibilityLabel,
  accessibilityRemoveTraits,
  animation,
  Animation,
  font,
  foregroundStyle,
  opacity,
  redacted,
} from '@expo/ui/swift-ui/modifiers'
import { useEffect, useState, type ReactNode } from 'react'
import { PixelRatio } from 'react-native'
import { useReducedMotion } from '../loading/reducedMotion'
import { m } from '../paraglide/messages'
import { Avatar } from '../profile/Avatar'
import { LARGE_TEXT } from '../ui/a11y/textScale'
import type { Member } from './region'

const muted = foregroundStyle({ style: 'secondary', type: 'hierarchical' })
const small = [font({ textStyle: 'footnote' }), muted]
// Expo UI's row is a button, also one that opens nothing.
const shown = [accessibilityRemoveTraits(['isButton'])]
// What a bar is as wide as: the system draws it over this text.
const NAME = 'Xxxxxxxxxxxx'
const VALUE = 'Xxxxxxxx'
// As many rows as a small region has.
const WAITING = [undefined, undefined, undefined]

// A `Text` of its own: the row draws a plain string as large and dark as the name.
const below = (lines: (false | string | undefined)[], modifiers = small) => {
  const text = lines.filter(Boolean).join('\n')
  return text ? <Text modifiers={modifiers}>{text}</Text> : undefined
}

/** What a `ListItem` of a region needs, a grey bar standing for what has not arrived. `waiting` while any of it is missing. */
export function useRows(waiting = false) {
  const still = useReducedMotion()
  // The bars pulse together, as the app's other placeholders do.
  const [dim, setDim] = useState(false)
  useEffect(() => {
    if (!waiting || still) return
    const beat = setInterval(() => setDim((was) => !was), 1000)
    return () => clearInterval(beat)
  }, [still, waiting])

  const bar = (sample: string, look = [muted]) => (
    <Text
      modifiers={[
        ...look,
        redacted(),
        opacity(dim ? 0.6 : 1),
        animation(Animation.easeInOut({ duration: 1 }), dim),
        accessibilityLabel(m.common_syncing()),
      ]}
    >
      {sample}
    </Text>
  )

  /** A row's title. */
  const title = (text: string | undefined): ReactNode => text ?? bar(NAME, [])

  /** A row that only shows its value: at the end, and in large text below the name. No arrow, which is what leads on. */
  const value = (testID: string, text: string | undefined): Partial<ListItemProps> => {
    const end = text == null ? bar(VALUE) : <Text modifiers={[muted]}>{text}</Text>
    return PixelRatio.getFontScale() > LARGE_TEXT
      ? { modifiers: shown, supportingText: end, testID }
      : { modifiers: shown, testID, trailing: end }
  }

  /** A member: their letter, who invited them below the name, and the role where a row's value stands. Without one, a
   *  row for a member who has not arrived. */
  const member = (of: Member | undefined, index: number): Partial<ListItemProps> => (of ? here(of) : waitingRow(index))

  const waitingRow = (index: number): Partial<ListItemProps> => ({
    children: bar(NAME, []),
    leading: <Avatar name={undefined} />,
    modifiers: shown,
    testID: `memberWaiting-${index}`,
  })

  const here = ({ id, invitedBy, name, role }: Member): Partial<ListItemProps> => {
    const large = PixelRatio.getFontScale() > LARGE_TEXT
    return {
      children: name,
      leading: <Avatar name={name} />,
      modifiers: shown,
      supportingText: below([large && role, invitedBy && m.regions_invitedBy({ name: invitedBy })]),
      testID: `member-${id}`,
      trailing: large ? undefined : <Text modifiers={[muted]}>{role}</Text>,
    }
  }

  /** The members' rows, or three in their place while they are on their way. */
  const members = (list: readonly Member[] | undefined) => (list ?? WAITING).map(member)

  return { members, title, value }
}
