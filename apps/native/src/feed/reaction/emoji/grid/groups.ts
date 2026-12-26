import type { IconName } from '@grnyte/shared/theme/icons'
import { m } from '../../../../paraglide/messages'

interface Group {
  icon: IconName
  title: () => string
}

/** By an emoji's `group`. The third holds only parts of emoji and never shows. */
export const GROUPS: readonly (Group | undefined)[] = [
  { icon: 'smile', title: m.reactions_emojiSmileys },
  { icon: 'user', title: m.reactions_emojiPeople },
  undefined,
  { icon: 'paw', title: m.reactions_emojiAnimals },
  { icon: 'food', title: m.reactions_emojiFood },
  { icon: 'car', title: m.reactions_emojiTravel },
  { icon: 'ball', title: m.reactions_emojiActivities },
  { icon: 'lightbulb', title: m.reactions_emojiObjects },
  { icon: 'heart', title: m.reactions_emojiSymbols },
  { icon: 'flag', title: m.reactions_emojiFlags },
]
