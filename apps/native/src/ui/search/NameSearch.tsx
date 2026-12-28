import { Stack } from 'expo-router'
import { m } from '../../paraglide/messages'

export interface NameSearchProps {
  onSearch: (text: string) => void
}

/** The search of a page of people: Apple's, in its title bar. */
export function NameSearch({ onSearch }: NameSearchProps) {
  return (
    <Stack.Screen
      options={{
        headerSearchBarOptions: {
          autoCapitalize: 'words',
          hideNavigationBar: false,
          hideWhenScrolling: false,
          obscureBackground: false,
          onChangeText: ({ nativeEvent }) => onSearch(nativeEvent.text),
          placeholder: m.common_searchShort(),
          placement: 'stacked',
        },
      }}
    />
  )
}
