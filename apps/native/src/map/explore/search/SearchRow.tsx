import { ICONS } from '@grnyte/shared/theme/icons'
import { Stack } from 'expo-router'
import { useEffect, useImperativeHandle, useRef, type Ref } from 'react'
import type { SearchBarCommands } from 'react-native-screens'
import { m } from '../../../paraglide/messages'
import { useTheme } from '../../../theme/useTheme'
import { filterLabel } from './filterLabel'

export interface SearchRowProps {
  filtered: boolean
  /** The way out of the search that iOS draws beside the field. */
  onEnd: () => void
  onFilter: () => void
  onFocus: (focused: boolean) => void
  onSearch: (text: string) => void
  /** The keyboard's Search key, with the field's text: pressed right after a letter, it comes before `search` has it. */
  onSubmit: (text: string) => void
  ref?: Ref<SearchRowRef>
  search: string
  shown: boolean
  /** A search is being typed: Android's field shows its way out. */
  typing: boolean
}

export interface SearchRowRef {
  blur: () => void
  /** Leaves the search: the field loses its text and the focus. */
  end: () => void
  /** Puts a text into the field, or none, and searches for it. */
  setText: (text: string) => void
}

/** Search and filter over the map: Apple's search field and a button, both in the header of the stack. */
export function SearchRow({
  filtered,
  onEnd,
  onFilter,
  onFocus,
  onSearch,
  onSubmit,
  ref,
  search,
  shown,
}: SearchRowProps) {
  const { tint } = useTheme()
  const bar = useRef<SearchBarCommands>(null)
  const start = useRef(search)
  useImperativeHandle(
    ref,
    () => ({
      blur: () => bar.current?.blur(),
      // As its own way out, which tells `onEnd`.
      end: () => bar.current?.cancelSearch(),
      setText: (text) => {
        // Only typing reports a change.
        bar.current?.setText(text)
        onSearch(text)
      },
    }),
    [onSearch],
  )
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
          onCancelButtonPress: onEnd,
          onChangeText: ({ nativeEvent }) => onSearch(nativeEvent.text),
          onFocus: () => onFocus(true),
          onSearchButtonPress: ({ nativeEvent }) => onSubmit(nativeEvent.text),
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
            // Not `prominent`, which Apple keeps for actions such as Done.
            icon: { name: filtered ? `${ICONS.filter.sf}.circle.fill` : ICONS.filter.sf, type: 'sfSymbol' },
            label: m.common_filter(),
            onPress: onFilter,
            tintColor: filtered ? tint : undefined,
            type: 'button',
          },
        ],
      }}
    />
  )
}
