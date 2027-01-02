import { Stack } from 'expo-router'
import type { Ref } from 'react'
import type { SearchBarCommands } from 'react-native-screens'
import { m } from '../../paraglide/messages'
import type { SearchFieldRef } from './SearchFieldRef'
import { useSearchBar } from './useSearchBar'

export interface NameSearchProps {
  /** Android's spoken name. On iOS the placeholder is the name: the system's field takes no other. */
  label?: string
  onSearch: (text: string) => void
  /** Says what is searched. */
  placeholder?: string
  ref?: Ref<SearchFieldRef>
  /** What is searched when the field appears: after that it keeps its own text. */
  start?: string
}

const endSearch = (bar: SearchBarCommands, onSearch: (text: string) => void) => {
  bar.clearText()
  bar.blur()
  onSearch('')
}

/** The search of a page's list: Apple's, in its title bar. */
export function NameSearch({ onSearch, placeholder = m.common_searchShort(), ref, start = '' }: NameSearchProps) {
  const { attach } = useSearchBar({ end: endSearch, onSearch, ref, start })
  return (
    <Stack.Screen
      options={{
        headerSearchBarOptions: {
          autoCapitalize: 'words',
          hideNavigationBar: false,
          hideWhenScrolling: false,
          obscureBackground: false,
          onChangeText: ({ nativeEvent }) => onSearch(nativeEvent.text),
          placeholder,
          placement: 'stacked',
          ref: attach,
        },
      }}
    />
  )
}
