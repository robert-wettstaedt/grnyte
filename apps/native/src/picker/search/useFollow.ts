import { useEffect, useRef } from 'react'
import type { SearchFieldRef } from '../../ui/search/SearchFieldRef'
import { caughtUp, reported, START } from './follow'

/** The search field follows a `query` the caller sets itself, and never one that is its own typing, also late. */
export function useFollow(query: string, onSearch: ((text: string) => void) | undefined) {
  const field = useRef<SearchFieldRef>(null)
  const seen = useRef(START(query))
  useEffect(() => {
    const { state, write } = caughtUp(seen.current, query)
    seen.current = state
    if (write) field.current?.setText(query)
  }, [query])
  const search = (text: string) => {
    seen.current = reported(seen.current, text, query)
    onSearch?.(text)
  }
  return { field, search }
}
