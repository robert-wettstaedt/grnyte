import { useDeferredValue, useState } from 'react'
import { EmojiGrid } from './grid/EmojiGrid'
import type { Emoji } from './search'
import { SearchField } from './SearchField'

interface Props {
  /** All of them, once they are read. */
  emoji: Emoji[] | undefined
  onChoose: (emoji: string) => void
  /** The emoji the reader holds. */
  own: string | undefined
}

/** The search field and what it finds. */
export function EmojiSearch({ emoji, onChoose, own }: Props) {
  const [query, setQuery] = useState('')
  // The field answers each letter at once, and the emoji follow.
  const sought = useDeferredValue(query).trim()
  return (
    <>
      <SearchField filled={query !== ''} onChange={setQuery} />
      {emoji && <EmojiGrid emoji={emoji} onChoose={onChoose} own={own} query={sought} />}
    </>
  )
}
