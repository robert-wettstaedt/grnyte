import { isLiquidGlassAvailable } from 'expo-glass-effect'
import { Stack } from 'expo-router'
import { TITLE } from './sheetTitle'

/** From iOS 26 a sheet is glass at half height, and the router's own background would cover it. Before, it is needed. */
export const SHEET_LOOK = isLiquidGlassAvailable() ? { contentStyle: { backgroundColor: 'transparent' } } : {}

/** The pages of a sheet over the map, each with the system's title bar. */
export function SheetStack() {
  return (
    <Stack
      screenOptions={{
        ...SHEET_LOOK,
        headerBackButtonDisplayMode: 'minimal',
        headerShadowVisible: false,
        headerTitleStyle: TITLE,
      }}
    />
  )
}
