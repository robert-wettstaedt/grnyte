import en from '@grnyte/shared/messages/en'
import { Stack } from 'expo-router'

export interface ClimberSearchProps {
  onSearch: (text: string) => void
}

/** The search of the climbers' page: Apple's, in the sheet's title bar. */
export function ClimberSearch({ onSearch }: ClimberSearchProps) {
  return (
    <Stack.Screen
      options={{
        headerSearchBarOptions: {
          autoCapitalize: 'none',
          hideNavigationBar: false,
          hideWhenScrolling: false,
          obscureBackground: false,
          onChangeText: ({ nativeEvent }) => onSearch(nativeEvent.text),
          placeholder: en.common_searchShort,
          placement: 'stacked',
        },
      }}
    />
  )
}
