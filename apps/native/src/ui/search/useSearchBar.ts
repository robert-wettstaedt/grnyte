import { useImperativeHandle, useRef, useState, type Ref, type RefObject } from 'react'
import type { SearchBarCommands } from 'react-native-screens'
import type { SearchFieldRef } from './SearchFieldRef'

interface Options {
  /** How this field ends its search. */
  end: (bar: SearchBarCommands, onSearch: (text: string) => void) => void
  onSearch: (text: string) => void
  ref: Ref<SearchFieldRef> | undefined
  /** What was searched before the field was there. */
  start: string
}

/** Apple's search field of a title bar as a `SearchFieldRef`. Give `attach` to `headerSearchBarOptions.ref`. */
export function useSearchBar({ end, onSearch, ref, start }: Options) {
  const bar = useRef<SearchBarCommands>(null)
  const first = useRef<string>(start)
  useImperativeHandle(
    ref,
    () => ({
      blur: () => bar.current?.blur(),
      end: () => bar.current && end(bar.current, onSearch),
      setText: (text) => {
        // Only typing reports a change.
        bar.current?.setText(text)
        onSearch(text)
      },
    }),
    [end, onSearch],
  )
  // The field keeps its own text: only what was searched before it was there has to be put in. The title bar gets
  // the field after the first effects, so the ref itself writes it.
  const [attach] = useState((): RefObject<null | SearchBarCommands> => ({
    get current() {
      return bar.current
    },
    set current(field) {
      bar.current = field
      if (!field || first.current === '') return
      field.setText(first.current)
      first.current = ''
    },
  }))
  return { attach }
}
