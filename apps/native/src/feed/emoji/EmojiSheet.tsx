import { useEffect, useState } from 'react'
import { Platform } from 'react-native'
import { m } from '../../paraglide/messages'
import { getLocale, type Locale } from '../../paraglide/runtime'
import { Sheet, type SheetProps } from '../../ui/sheet/Sheet'
import { EmojiSearch } from './EmojiSearch'
import { loadEmoji, type Emoji } from './search'

interface Props extends Pick<SheetProps, 'onClose' | 'open'> {
  onChoose: (emoji: string) => void
  /** The emoji the reader holds. */
  own: string | undefined
}

/** The newest emoji the oldest system the app runs on can draw. */
const NEWEST = Platform.OS === 'ios' ? 16 : 14

/** Read once for all sheets: every ascent in the feed can have one. */
const read: Partial<Record<Locale, Emoji[]>> = {}
const allEmoji = async (locale: Locale) => (read[locale] ??= await loadEmoji(locale, NEWEST))

/** Every emoji, with a search in the reader's language. */
export function EmojiSheet({ onChoose, onClose, open, own }: Props) {
  const [emoji, setEmoji] = useState<Emoji[]>()
  useEffect(() => {
    if (open && !emoji) void allEmoji(getLocale()).then(setEmoji)
  }, [emoji, open])
  return (
    <Sheet onClose={onClose} open={open} tall title={m.reactions_all()}>
      <EmojiSearch emoji={emoji} onChoose={onChoose} own={own} />
    </Sheet>
  )
}
