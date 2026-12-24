import { Stack } from 'expo-router'
import { View } from 'react-native'
import { backBar } from '../../button/backBar.android'
import { useTheme } from '../../theme/useTheme'
import { TITLE } from './sheetTitle'

/** Material's corners. */
export const SHEET_LOOK = { sheetCornerRadius: 28 }

/** As `SheetStack.tsx`, with a title bar in the colour of its page. */
export function SheetStack() {
  const { background, muted } = useTheme()
  return (
    <View style={{ backgroundColor: background, flex: 1 }}>
      {/* Material's drag handle, which the router's sheet leaves out. Only a sign: the title takes the drag too. */}
      <View
        style={{
          alignSelf: 'center',
          backgroundColor: muted,
          borderRadius: 2,
          height: 4,
          marginVertical: 10,
          width: 32,
        }}
      />
      <Stack
        screenOptions={{
          ...backBar,
          headerShadowVisible: false,
          headerStyle: { backgroundColor: background },
          headerTitleStyle: TITLE,
          // A sheet starts below the status bar, whose height the title bar would add again.
          unstable_nativeProps: { headerConfig: { disableTopInsetApplication: true } },
        }}
      />
    </View>
  )
}
