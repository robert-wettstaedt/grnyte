import { DarkTheme, DefaultTheme, ThemeProvider } from 'expo-router'
import { setBackgroundColorAsync } from 'expo-system-ui'
import { useEffect, type ReactNode } from 'react'
import { StatusBar, useColorScheme } from 'react-native'
import { navigationColors } from './roles'
import { useTheme } from './useTheme'

/** The navigator and the window take the theme, so neither stays light when the system turns dark. */
export function AppTheme({ children }: { children: ReactNode }) {
  const theme = useTheme()
  const dark = useColorScheme() === 'dark'
  useEffect(() => void setBackgroundColorAsync(theme.background), [theme.background])
  return (
    <ThemeProvider value={{ ...(dark ? DarkTheme : DefaultTheme), colors: navigationColors(theme) }}>
      {/* Android keeps white status bar icons on the light window without this. */}
      <StatusBar barStyle={dark ? 'light-content' : 'dark-content'} />
      {children}
    </ThemeProvider>
  )
}
