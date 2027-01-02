import { ListItem } from '@expo/ui'
import type { ReactNode } from 'react'
import { RowNote } from '../../forms/fields/firstAscensionists/RowNote'
import { selectable } from '../../forms/fields/tags/selectable'
import type { Choice } from '../data/save'
import { ValueGroup } from './ValueGroup'
import { ValueText } from './ValueText'

interface Props {
  chosen: Choice
  label: string
  onChoose: (side: Choice) => void
  /** Shows both values at once: the rows then only name the sides. */
  picture?: ReactNode
  sides: Record<Choice, SideValue>
}

interface SideValue {
  /** Which side it comes from. */
  caption: string
  said?: string
  shown?: ReactNode
  /** `shown` has no text that a screen reader could read. */
  wordless?: boolean
}

/** One field that both sides fill: both values in full, one of them chosen. The survivor's stands first. */
export const ValueSection = ({ chosen, label, onChoose, picture, sides }: Props) => (
  <ValueGroup picture={picture} title={label}>
    {(['survivor', 'source'] as const).map((side) => {
      const { caption, said, shown, wordless } = sides[side]
      const words = [said, caption].filter(Boolean).join(', ')
      return (
        <ListItem
          key={side}
          {...selectable(side === chosen, () => onChoose(side), {
            before: wordless ? `${label}: ${said}` : label,
            one: true,
            said: `${label}: ${words}`,
          })}
          supportingText={shown == null ? undefined : <RowNote>{caption}</RowNote>}
        >
          {shown ?? <ValueText>{caption}</ValueText>}
        </ListItem>
      )
    })}
  </ValueGroup>
)
