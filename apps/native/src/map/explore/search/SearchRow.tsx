import { ICONS } from '@grnyte/shared/theme/icons'
import { Stack } from 'expo-router'
import { useEffect, useImperativeHandle, useRef, type Ref } from 'react'
import type { SearchBarCommands } from 'react-native-screens'
import { m } from '../../../paraglide/messages'
import { useTheme } from '../../../theme/useTheme'
import { filterLabel } from './filterLabel'

export interface SearchRowProps {
  filtered: boolean
  onFilter: () => void
  onFocus: (focused: boolean) => void
  onSearch: (text: string) => void
  ref?: Ref<SearchRowRef>
  search: string
  shown: boolean
}

export interface SearchRowRef {
  blur: () => void
}

/** Search and filter over the map: Apple's search field and a button, both in the header of the stack. */
export function SearchRow({ filtered, onFilter, onFocus, onSearch, ref, search, shown }: SearchRowProps) {
  const { tint } = useTheme()
  const bar = useRef<SearchBarCommands>(null)
  const start = useRef(search)
  useImperativeHandle(ref, () => ({ blur: () => bar.current?.blur() }), [])
  // The field keeps its own text: only what was searched before it was there has to be put in.
  useEffect(() => {
    if (start.current !== '') bar.current?.setText(start.current)
  }, [])

  // One object, not `Stack.SearchBar` and `Stack.Toolbar`: each of those shows the header, whatever `shown` says.
  return (
    <Stack.Screen
      options={{
        headerSearchBarOptions: {
          allowToolbarIntegration: false,
          autoCapitalize: 'none',
          hideNavigationBar: false,
          hideWhenScrolling: false,
          obscureBackground: false,
          onBlur: () => onFocus(false),
          onChangeText: ({ nativeEvent }) => onSearch(nativeEvent.text),
          onFocus: () => onFocus(true),
          placeholder: m.common_searchShort(),
          // With an empty title, what keeps the field open in one row on an iPhone.
          placement: 'integrated',
          ref: bar,
        },
        headerShown: shown,
        headerTransparent: true,
        title: '',
        unstable_headerLeftItems: () => [
          {
            accessibilityLabel: filterLabel(filtered),
            icon: { name: ICONS.filter.sf, type: 'sfSymbol' },
            label: m.common_filter(),
            onPress: onFilter,
            tintColor: filtered ? tint : undefined,
            type: 'button',
            variant: filtered ? 'prominent' : 'plain',
          },
        ],
      }}
    />
  )
}
